import { connectMongo, getDb, closeMongo } from '../bootstrap/database.js';
import { typesenseClient, ALIAS_PRODUCTS, getCollectionSchema } from '../bootstrap/typesense.js';
import { generateEmbedding } from '../features/search/embed-text.js';
import { ENV } from '../bootstrap/env.js';
import { logger } from '../bootstrap/logger.js';

async function runReindex(): Promise<void> {
  logger.info('🔄 Starting Jaldi V2 Mongo -> Typesense Re-Index with Alias Switch...');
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
    let vector = p.embedding;
    if (!vector || vector.length === 0) {
      const embedText = `${p.title} | Brand: ${p.brand || 'Generic'} | Category: ${p.category} | ${(p.flat_search_tokens || []).join(', ')}`;
      vector = await generateEmbedding(embedText);
      await db.collection('products').updateOne({ productId: p.productId }, { $set: { embedding: vector } });
    }

    const doc = {
      id: p.productId,
      title: p.title,
      brand: p.brand || 'Generic',
      category: p.category,
      aisle: p.category,
      tags: p.flat_search_tokens || [],
      flat_search_tokens: p.flat_search_tokens || [],
      available_store_ids: p.available_store_ids || ['store_delhi_south_01'],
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

  logger.info({ alias: ALIAS_PRODUCTS, switchedTo: newCollectionName }, '✅ Alias switch complete! Zero downtime reindex.');
  await closeMongo();
  process.exit(0);
}

runReindex();

