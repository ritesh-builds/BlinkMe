import { connectMongo, getDb, closeMongo } from '../bootstrap/database.js';
import { typesenseClient, ALIAS_PRODUCTS, getCollectionSchema } from '../bootstrap/typesense.js';
import { generateEmbedding } from '../features/search/embed-text.js';
import { ENV } from '../bootstrap/env.js';
import { logger } from '../bootstrap/logger.js';
import { ALL_STORE_IDS } from '../locations/stores.js';

async function runReindex(): Promise<void> {
  const forceReembed = process.argv.includes('--reembed');
  logger.info({ forceReembed }, '🔄 Starting BlinkMe Mongo -> Typesense Re-Index with Alias Switch...');
  await connectMongo();
  const db = getDb();

  // 1. Create a new timestamped Typesense collection
  const newCollectionName = `${ENV.TYPESENSE_COLLECTION_PREFIX}products_${Date.now()}`;
  await typesenseClient.collections().create(getCollectionSchema(newCollectionName));
  logger.info({ newCollection: newCollectionName }, 'Created new Typesense collection');

  // 2. Stream products from MongoDB and index into new collection
  const products = await db.collection('products').find({}).toArray();
  logger.info({ count: products.length }, 'Re-indexing products from Mongo');

  for (const p of products) {
    const tokens =
      (Array.isArray(p.flat_search_tokens) && p.flat_search_tokens.length > 0
        ? p.flat_search_tokens
        : p.admin_tags) || [];

    let vector = p.embedding;
    if (forceReembed || !vector || vector.length !== ENV.AI_EMBED_DIMS) {
      const embedText = `${p.title} | Brand: ${p.brand || 'Generic'} | Category: ${p.category} | ${tokens.join(', ')}`;
      vector = await generateEmbedding(embedText);
      await db.collection('products').updateOne(
        { productId: p.productId },
        { $set: { embedding: vector, flat_search_tokens: tokens, status: 'indexed', indexedAt: new Date() } }
      );
    }

    const doc = {
      id: p.productId,
      title: p.title,
      brand: p.brand || 'Generic',
      category: p.category,
      aisle: p.category,
      tags: tokens,
      flat_search_tokens: tokens,
      available_store_ids: p.available_store_ids || ALL_STORE_IDS,
      price: Number(p.price),
      in_stock: true,
      embedding: vector
    };

    await typesenseClient.collections(newCollectionName).documents().upsert(doc);
  }

  // 3. Atomically switch the alias to point to the new collection
  await typesenseClient.aliases().upsert(ALIAS_PRODUCTS, {
    collection_name: newCollectionName
  });

  logger.info({ alias: ALIAS_PRODUCTS, collection: newCollectionName }, '🎉 Alias switched cleanly! Zero-downtime reindex complete.');
  await closeMongo();
  process.exit(0);
}

runReindex().catch((err) => {
  logger.error({ err }, 'Reindex failed');
  process.exit(1);
});
