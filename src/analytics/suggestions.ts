import { getDb } from '../bootstrap/database.js';
import { evaluateTagSafety } from '../ai/tagging/tag-guard.js';
import { typesenseClient, ALIAS_PRODUCTS } from '../bootstrap/typesense.js';
import { logger } from '../bootstrap/logger.js';

export interface TagCandidate {
  query: string;
  productId: string;
  productTitle: string;
  category: string;
  clicksCount: number;
  distinctShoppers: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Records a vector-only match as an AI tag candidate
 */
export async function recordTagCandidate(candidate: {
  query: string;
  productId: string;
  productTitle: string;
  category: string;
  shopperId: string;
}): Promise<void> {
  const db = getDb();
  const cleanQuery = candidate.query.trim().toLowerCase();

  await db.collection('tag_candidates').updateOne(
    { query: cleanQuery, productId: candidate.productId },
    {
      $setOnInsert: {
        query: cleanQuery,
        productId: candidate.productId,
        productTitle: candidate.productTitle,
        category: candidate.category,
        status: 'pending',
        createdAt: new Date()
      },
      $inc: { clicksCount: 1 },
      $addToSet: { shoppers: candidate.shopperId },
      $set: { updatedAt: new Date() }
    },
    { upsert: true }
  );
}

/**
 * Retrieves pending tag suggestions for the Admin panel
 */
export async function getPendingSuggestions(): Promise<any[]> {
  const db = getDb();
  const candidates = await db.collection('tag_candidates')
    .find({ status: 'pending' })
    .sort({ clicksCount: -1 })
    .limit(50)
    .toArray();

  return candidates.map(c => ({
    id: c._id.toString(),
    query: c.query,
    productId: c.productId,
    productTitle: c.productTitle,
    category: c.category,
    clicksCount: c.clicksCount,
    distinctShoppers: (c.shoppers || []).length,
    status: c.status
  }));
}

/**
 * Admin approves a suggested tag -> passes tag safety gate -> goes live in Mongo & Typesense
 */
export async function approveSuggestion(candidateId: string): Promise<{ success: boolean; reason?: string }> {
  const db = getDb();
  const { ObjectId } = await import('mongodb');

  const candidate = await db.collection('tag_candidates').findOne({ _id: new ObjectId(candidateId) });
  if (!candidate) {
    return { success: false, reason: 'Candidate not found' };
  }

  // 1. Must pass the Tag Safety Gate (fails closed)
  const safety = await evaluateTagSafety(candidate.query, candidate.productTitle, candidate.category);
  if (!safety.isAllowed) {
    await db.collection('tag_candidates').updateOne(
      { _id: candidate._id },
      { $set: { status: 'rejected', rejectReason: safety.reason } }
    );
    return { success: false, reason: `Safety Gate rejected tag: ${safety.reason}` };
  }

  // 2. Add to MongoDB product
  await db.collection('products').updateOne(
    { productId: candidate.productId },
    {
      $addToSet: {
        'tags.romanized': candidate.query,
        flat_search_tokens: candidate.query
      }
    }
  );

  // 3. Update in Typesense
  try {
    const product = await db.collection('products').findOne({ productId: candidate.productId });
    if (product) {
      await typesenseClient.collections(ALIAS_PRODUCTS).documents(candidate.productId).update({
        flat_search_tokens: product.flat_search_tokens
      });
    }
  } catch (err: any) {
    logger.warn({ err: err.message }, 'Failed to update Typesense document tokens');
  }

  // 4. Mark approved in DB
  await db.collection('tag_candidates').updateOne(
    { _id: candidate._id },
    { $set: { status: 'approved', approvedAt: new Date() } }
  );

  logger.info({ query: candidate.query, productId: candidate.productId }, 'Tag candidate approved and activated');
  return { success: true };
}

/**
 * Admin rejects a suggested tag
 */
export async function rejectSuggestion(candidateId: string): Promise<boolean> {
  const db = getDb();
  const { ObjectId } = await import('mongodb');

  await db.collection('tag_candidates').updateOne(
    { _id: new ObjectId(candidateId) },
    { $set: { status: 'rejected', rejectedAt: new Date() } }
  );
  return true;
}

