import { typesenseClient, ALIAS_PRODUCTS } from '../bootstrap/typesense.js';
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
    store = STORES[0]; // Default Hauz Khas
  }

  // 2. Intent Detection ("mujhe chai peeni hai")
  const intent = detectIntent(rawQ);

  // 3. Query Parsing ("amul doodh 1 litre 60 se kam")
  const ignoreList = (req.ignore || '').split(',').map(s => s.trim().toLowerCase());
  const parsed = parseSearchQuery(rawQ, ignoreList);

  // 4. Check Hinglish Query Rewrite from Cache
  const cachedRewrite = await getCachedQueryRewrite(parsed.cleanQuery);
  const effectiveQuery = cachedRewrite || (intent ? intent.expandedKeywords.join(' ') : parsed.cleanQuery);

  // Trigger background rewrite for next time
  if (!cachedRewrite && !intent) {
    triggerAsyncQueryRewrite(rawQ).catch(() => {});
  }

  // 5. Typesense Hybrid Query
  let hits: any[] = [];
  let matchedBy: 'keyword' | 'vector' | 'hybrid' | 'zero' = 'zero';

  try {
    const queryVector = await generateEmbedding(effectiveQuery);

    const filterConditions = [`available_store_ids:=[${store.storeId}]`, 'in_stock:=true'];
    if (parsed.filterByExpression) {
      filterConditions.push(parsed.filterByExpression);
    }
    if (intent && intent.categories.length > 0) {
      filterConditions.push(`category:=[${intent.categories.map(c => `\`${c}\``).join(',')}]`);
    }

    const searchParams: any = {
      q: effectiveQuery,
      query_by: 'title,flat_search_tokens,brand,category',
      vector_query: `embedding:([${queryVector.join(',')}], k: 40, alpha: 0.65)`,
      filter_by: filterConditions.join(' && '),
      prefix: true,
      num_typos: 2,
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
    logger.warn({ err: err.message }, 'Typesense search execution warning');
  }

  // 6. Record Zero-Result Query to Redis
  if (hits.length === 0) {
    try {
      await redis.zincrby('zero_searches', 1, rawQ.toLowerCase());
    } catch {}
  } else {
    // Record top search
    try {
      await redis.zincrby('searches:top:today', 1, rawQ.toLowerCase());
    } catch {}
  }

  // 7. Publish Search Event to Kafka (`jaldi.search.events`)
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

  try {
    const res = await typesenseClient
      .collections(ALIAS_PRODUCTS)
      .documents()
      .search({
        q: query.trim(),
        query_by: 'title,flat_search_tokens',
        filter_by: `available_store_ids:=[${storeId}] && in_stock:=true`,
        prefix: true,
        per_page: 5
      });

    return (res.hits || []).map((h: any) => h.document.title);
  } catch {
    return [];
  }
}

/**
 * Empty search box: trending categories & popular products in the store.
 * Shopper personal searches are NEVER shown!
 */
export async function getPopularInStore(storeId: string = 'store_delhi_south_01') {
  return {
    trendingCategories: [
      { name: 'Dairy & Breakfast', icon: '🥛' },
      { name: 'Vegetables & Fruits', icon: '🥔' },
      { name: 'Munchies & Snacks', icon: '🍿' },
      { name: 'Cold Drinks & Juices', icon: '🥤' },
      { name: 'Instant & Frozen', icon: '🍜' }
    ],
    popularKeywords: ['doodh', 'aaloo', 'amul butter', 'onion', 'bread', 'maggi', 'curd']
  };
}

