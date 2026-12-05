import { typesenseClient, ALIAS_PRODUCTS } from '../bootstrap/typesense.js';
import { getDb } from '../bootstrap/database.js';
import { redis } from '../bootstrap/redis.js';
import { parseSearchQuery } from './query-parser.js';
import { detectIntent } from './intents.js';
import { getCachedQueryRewrite, triggerAsyncQueryRewrite } from '../ai/query-rewrite.js';
import { generateEmbedding } from '../features/search/embed-text.js';
import { resolveStoreByPincode, STORES } from '../locations/stores.js';
import { getKafkaProducer, TOPICS } from '../bootstrap/kafka.js';
import { SearchEvent } from '../analytics/event.types.js';
import { logger } from '../bootstrap/logger.js';
import { randomUUID } from 'crypto';

export interface SearchRequest {
  q: string;
  pincode?: string;
  storeId?: string;
  page?: number;
  ignore?: string; // comma separated: brand,price,size
  shopperId?: string;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * MongoDB fallback search when Typesense is unavailable, still syncing, or returns zero hits
 * due to embedding/index lag. Respects dark store & parsed price/brand filters.
 */
async function fallbackMongoSearch(
  query: string,
  storeId: string,
  options: {
    brand?: string;
    maxPrice?: number;
    minPrice?: number;
    categories?: string[];
    page: number;
    perPage: number;
  }
) {
  try {
    const db = getDb();
    const tokens = query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(t => t.length >= 2);

    const mongoFilter: any = {
      available_store_ids: storeId
    };

    if (options.brand) {
      mongoFilter.brand = { $regex: escapeRegex(options.brand), $options: 'i' };
    }
    if (options.maxPrice !== undefined || options.minPrice !== undefined) {
      mongoFilter.price = {};
      if (options.maxPrice !== undefined) mongoFilter.price.$lte = options.maxPrice;
      if (options.minPrice !== undefined) mongoFilter.price.$gte = options.minPrice;
    }
    if (options.categories && options.categories.length > 0) {
      mongoFilter.category = { $in: options.categories };
    }

    if (tokens.length > 0) {
      const tokenClauses = tokens.map(tok => {
        // Also tolerate minor vowel/trailing spelling differences like aalo -> aloo
        const prefix = tok.length >= 4 ? tok.slice(0, -1) : tok;
        const rx = new RegExp(escapeRegex(prefix), 'i');
        return {
          $or: [
            { title: rx },
            { brand: rx },
            { category: rx },
            { flat_search_tokens: rx },
            { admin_tags: rx }
          ]
        };
      });
      mongoFilter.$and = tokenClauses;
    }

    const docs = await db
      .collection('products')
      .find(mongoFilter)
      .skip((options.page - 1) * options.perPage)
      .limit(options.perPage)
      .toArray();

    return docs.map(doc => ({
      document: {
        id: doc.productId,
        productId: doc.productId,
        title: doc.title,
        brand: doc.brand,
        category: doc.category,
        aisle: doc.aisle || doc.category,
        pack_size: doc.pack_size,
        price: doc.price,
        flat_search_tokens: doc.flat_search_tokens || doc.admin_tags || [],
        available_store_ids: doc.available_store_ids || [],
        in_stock: true
      },
      score: 1
    }));
  } catch (err: any) {
    logger.warn({ err: err.message }, 'Mongo fallback search warning');
    return [];
  }
}

export async function executeSearch(req: SearchRequest) {
  const rawQ = (req.q || '').trim();
  const shopperId = req.shopperId || 'shopper_anon';
  const page = Math.max(1, Number(req.page) || 1);
  const perPage = 20;

  // 1. Resolve Dark Store
  let store = req.storeId ? STORES.find(s => s.storeId === req.storeId) : null;
  if (!store && req.pincode) {
    store = resolveStoreByPincode(req.pincode);
  }
  if (!store) {
    store = STORES[0];
  }

  // 2. Intent Detection ("mujhe chai peeni hai")
  const intent = detectIntent(rawQ);

  // 3. Query Parsing ("amul doodh 1 litre 60 se kam")
  const ignoreList = (req.ignore || '').split(',').map(s => s.trim().toLowerCase());
  const parsed = parseSearchQuery(rawQ, ignoreList);

  // 4. Check Hinglish Query Rewrite from Cache
  const cachedRewrite = await getCachedQueryRewrite(parsed.cleanQuery);
  const effectiveQuery = cachedRewrite || (intent ? intent.expandedKeywords.join(' ') : parsed.cleanQuery) || rawQ;

  // Trigger background rewrite for multi-word Hinglish queries
  if (!cachedRewrite && !intent) {
    triggerAsyncQueryRewrite(rawQ).catch(() => {});
  }

  // 5. Typesense Hybrid Query (with keyword-only retry + MongoDB fallback)
  let hits: any[] = [];
  let matchedBy: 'keyword' | 'vector' | 'hybrid' | 'zero' = 'zero';

  const filterConditions = [`available_store_ids:=[${store.storeId}]`, 'in_stock:=true'];
  if (parsed.filterByExpression) {
    filterConditions.push(parsed.filterByExpression);
  }
  if (intent && intent.categories.length > 0) {
    filterConditions.push(`category:=[${intent.categories.map(c => `\`${c}\``).join(',')}]`);
  }
  const filterBy = filterConditions.join(' && ');

  try {
    const queryVector = await generateEmbedding(effectiveQuery);

    const searchParams: any = {
      q: effectiveQuery,
      query_by: 'title,flat_search_tokens,brand,category',
      vector_query: `embedding:([${queryVector.join(',')}], k: 40, alpha: 0.65)`,
      filter_by: filterBy,
      prefix: true,
      num_typos: 2,
      drop_tokens_threshold: 1,
      page,
      per_page: perPage
    };

    const result = await typesenseClient
      .collections(ALIAS_PRODUCTS)
      .documents()
      .search(searchParams);

    hits = (result.hits || []).map((h: any) => ({
      document: h.document,
      score: h.hybrid_search_info ? h.hybrid_search_info.rank_score : h.text_match
    }));

    if (hits.length > 0) {
      const topInfo = result.hits?.[0]?.hybrid_search_info;
      matchedBy = topInfo && topInfo.vector_distance !== undefined ? 'hybrid' : 'keyword';
    }
  } catch (err: any) {
    logger.warn({ err: err.message }, 'Typesense hybrid search warning, retrying keyword-only search');

    // Retry keyword-only Typesense search (resilient against vector schema/dimension mismatch)
    try {
      const keywordResult = await typesenseClient
        .collections(ALIAS_PRODUCTS)
        .documents()
        .search({
          q: effectiveQuery,
          query_by: 'title,flat_search_tokens,brand,category',
          filter_by: filterBy,
          prefix: true,
          num_typos: 2,
          drop_tokens_threshold: 1,
          page,
          per_page: perPage
        });

      hits = (keywordResult.hits || []).map((h: any) => ({
        document: h.document,
        score: h.text_match
      }));
      if (hits.length > 0) matchedBy = 'keyword';
    } catch (kwErr: any) {
      logger.warn({ err: kwErr.message }, 'Typesense keyword search warning, falling back to MongoDB');
    }
  }

  // Fallback to MongoDB if Typesense returned nothing (e.g. pending Kafka index or container offline)
  if (hits.length === 0) {
    const mongoHits = await fallbackMongoSearch(effectiveQuery, store.storeId, {
      brand: parsed.brand,
      maxPrice: parsed.maxPrice,
      minPrice: parsed.minPrice,
      categories: intent?.categories,
      page,
      perPage
    });
    if (mongoHits.length > 0) {
      hits = mongoHits;
      matchedBy = 'keyword';
    }
  }

  // 6. Record Zero-Result / Top Query to Redis
  if (hits.length === 0) {
    try {
      await redis.zincrby('zero_searches', 1, rawQ.toLowerCase());
    } catch {}
  } else {
    try {
      await redis.zincrby('searches:top:today', 1, rawQ.toLowerCase());
    } catch {}
  }

  // 7. Publish Search Event to Kafka
  const event: SearchEvent = {
    eventId: `evt_search_${randomUUID()}`,
    type: 'search',
    query: rawQ,
    cleanQuery: effectiveQuery,
    pincode: req.pincode,
    storeId: store.storeId,
    city: store.city,
    hitsCount: hits.length,
    matchedBy,
    timestamp: new Date().toISOString(),
    shopperId
  };

  getKafkaProducer().then(producer => {
    producer.send({
      topic: TOPICS.SEARCH_EVENTS,
      messages: [{ key: shopperId, value: JSON.stringify(event) }]
    }).catch(() => {});
  }).catch(() => {});

  return {
    query: rawQ,
    cleanQuery: effectiveQuery,
    intent: intent?.intent,
    parsedFilters: {
      brand: parsed.brand,
      size: parsed.size,
      maxPrice: parsed.maxPrice
    },
    store: {
      id: store.storeId,
      name: store.name,
      city: store.city
    },
    page,
    hitsCount: hits.length,
    hits
  };
}

/**
 * Prefix autocomplete suggestion for the search dropdown (sends NO event)
 */
export async function getSearchSuggestions(query: string, storeId: string = 'store_delhi_south_01') {
  if (!query || query.trim().length < 2) return [];
  const trimmed = query.trim();

  try {
    const res = await typesenseClient
      .collections(ALIAS_PRODUCTS)
      .documents()
      .search({
        q: trimmed,
        query_by: 'title,flat_search_tokens',
        filter_by: `available_store_ids:=[${storeId}] && in_stock:=true`,
        prefix: true,
        num_typos: 2,
        per_page: 5
      });

    const titles = (res.hits || []).map((h: any) => h.document.title);
    if (titles.length > 0) return titles;
  } catch {
    // Fall through to Mongo suggestion fallback
  }

  try {
    const db = getDb();
    const rx = new RegExp(escapeRegex(trimmed), 'i');
    const docs = await db
      .collection('products')
      .find({
        available_store_ids: storeId,
        $or: [{ title: rx }, { flat_search_tokens: rx }, { admin_tags: rx }]
      })
      .limit(5)
      .toArray();
    return docs.map(d => d.title);
  } catch {
    return [];
  }
}

/**
 * Empty search box: trending categories & popular products in the store.
 * Shopper personal searches are NEVER shown!
 */
export async function getPopularInStore(_storeId: string = 'store_delhi_south_01') {
  return {
    trendingCategories: [
      { name: 'Dairy & Breakfast', icon: '🥛' },
      { name: 'Vegetables & Fruits', icon: '🥔' },
      { name: 'Munchies & Snacks', icon: '🍿' },
      { name: 'Cold Drinks & Juices', icon: '🥤' },
      { name: 'Instant & Frozen', icon: '🍜' }
    ],
    popularKeywords: ['doodh', 'aaloo', 'amul butter', 'onion', 'chawal', 'cheeni', 'curd']
  };
}
