import { typesenseClient } from '../../bootstrap/typesense.js';
import { redis } from '../../bootstrap/redis.js';
import { generateEmbedding } from './embed-text.js';
import { resolveDarkStoreByPincode } from '../products/categories.js';
import { ProductModel } from '../products/products.model.js';
import { ENV } from '../../bootstrap/env.js';
import { logger } from '../../bootstrap/logger.js';

export interface SearchOptions {
  query: string;
  storeId?: string;
  pincode?: string;
  limit?: number;
}

export async function executeHybridSearch(options: SearchOptions) {
  const { query, limit = 20 } = options;
  const trimmed = query.trim().toLowerCase();

  // 1. Resolve Hyperlocal Dark Store
  let targetStoreId = options.storeId;
  if (!targetStoreId && options.pincode) {
    const store = resolveDarkStoreByPincode(options.pincode);
    if (store) targetStoreId = store.storeId;
  }
  // Default fallback store if none specified
  if (!targetStoreId) {
    targetStoreId = 'store_delhi_south_01';
  }

  // 2. Check Redis Hot Query Cache
  const cacheKey = `qcache:${targetStoreId}:${trimmed}`;
  try {
    const cached = await redis.get(cacheKey);
    if (cached) {
      logger.info({ query: trimmed, storeId: targetStoreId }, 'Serving search from Redis Query Cache');
      return {
        cached: true,
        storeId: targetStoreId,
        hits: JSON.parse(cached)
      };
    }
  } catch (err: any) {
    logger.warn({ err: err.message }, 'Redis query cache read bypassed');
  }

  // 3. Generate Query Vector via BGE-M3
  const queryVector = await generateEmbedding(trimmed);

  // 4. Typesense Hybrid Search Query (Vector Similarity + Fuzzy Keywords + Dark Store Filter)
  let hits: any[] = [];
  try {
    const searchParams: any = {
      q: trimmed,
      query_by: 'title,flat_search_tokens,brand,category',
      vector_query: `embedding:([${queryVector.join(',')}], k: 40, alpha: 0.65)`,
      filter_by: `available_store_ids:=[${targetStoreId}] && in_stock:=true`,
      prefix: true,
      num_typos: 2,
      drop_tokens_threshold: 1,
      per_page: limit
    };

    const results = await typesenseClient
      .collections(ENV.TYPESENSE_COLLECTION)
      .documents()
      .search(searchParams);

    hits = (results.hits || []).map((h: any) => ({
      document: h.document,
      score: h.hybrid_search_info ? h.hybrid_search_info.rank_score : h.text_match
    }));
  } catch (err: any) {
    logger.warn({ err: err.message }, 'Typesense search failed, falling back to MongoDB text match');
    hits = await fallbackMongoSearch(trimmed, targetStoreId, limit);
  }

  // 5. Zero-Result Demand Mining: Log missed queries to Redis
  if (hits.length === 0) {
    try {
      await redis.zincrby('zero_searches', 1, trimmed);
      logger.info({ query: trimmed }, 'Zero-result query recorded for Admin Demand Mining');
    } catch (err: any) {
      logger.warn({ err: err.message }, 'Failed to record zero search');
    }
  } else {
    // Cache positive hits for 180 seconds
    try {
      await redis.set(cacheKey, JSON.stringify(hits), 'EX', 180);
    } catch (err: any) {
      // ignore cache set error
    }
  }

  return {
    cached: false,
    storeId: targetStoreId,
    hits
  };
}

/**
 * Fallback MongoDB search in case Typesense is offline during local boot
 */
async function fallbackMongoSearch(query: string, storeId: string, limit: number) {
  const docs = await ProductModel.find({
    $and: [
      { available_store_ids: storeId },
      { is_active: true },
      {
        $or: [
          { title: { $regex: query, $options: 'i' } },
          { flat_search_tokens: { $in: [query] } },
          { brand: { $regex: query, $options: 'i' } }
        ]
      }
    ]
  }).limit(limit);

  return docs.map(d => ({
    document: {
      id: d.productId,
      title: d.title,
      brand: d.brand,
      category: d.category,
      price: d.price,
      flat_search_tokens: d.flat_search_tokens,
      available_store_ids: d.available_store_ids
    },
    score: 1.0
  }));
}

/**
 * Admin Demand Mining: Get top unmatched queries
 */
export async function getTopMissedQueries(topN: number = 20) {
  try {
    // Returns array of [query, count, query, count...]
    const raw = await redis.zrevrange('zero_searches', 0, topN - 1, 'WITHSCORES');
    const results: { query: string; searchCount: number }[] = [];
    for (let i = 0; i < raw.length; i += 2) {
      results.push({
        query: raw[i],
        searchCount: parseInt(raw[i + 1], 10)
      });
    }
    return results;
  } catch (err: any) {
    return [];
  }
}

/**
 * 1-Click Alias / Connect: Maps an unmatched search query directly to an existing product
 */
export async function mapDemandQueryToProduct(query: string, productId: string) {
  const cleanQuery = query.trim().toLowerCase();
  const product = await ProductModel.findOne({ productId });
  if (!product) {
    throw new Error(`Product ${productId} not found`);
  }

  // Append query to flat_search_tokens if not already there
  if (!product.flat_search_tokens.includes(cleanQuery)) {
    product.flat_search_tokens.push(cleanQuery);
    product.tags.romanized.push(cleanQuery);
    await product.save();

    // Update Typesense document
    try {
      await typesenseClient
        .collections(ENV.TYPESENSE_COLLECTION)
        .documents(productId)
        .update({
          flat_search_tokens: product.flat_search_tokens
        });
    } catch (err: any) {
      logger.warn({ err: err.message }, 'Failed to update Typesense document tokens');
    }

    // Invalidate Redis query cache for this query
    await redis.del(`qcache:*:${cleanQuery}`);
    // Decrement or remove from zero_searches
    await redis.zrem('zero_searches', cleanQuery);
  }

  return { success: true, productId, mappedToken: cleanQuery };
}

