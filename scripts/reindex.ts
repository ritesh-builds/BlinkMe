import { connectMongo, getDb, closeMongo } from '../src/bootstrap/database.js';
import { typesenseClient, ALIAS_PRODUCTS, getCollectionSchema } from '../src/bootstrap/typesense.js';
import { generateEmbedding } from '../src/features/search/embed-text.js';
import { ENV } from '../src/bootstrap/env.js';
import { logger } from '../src/bootstrap/logger.js';

async function reindex(): Promise<void> {
  logger.info('🔄 Starting Jaldi V2 Mongo -> Typesense Re-Index with Alias Switch...');
  await connectMongo();
  const db = getDb();

  const newCollectionName = `${ENV.TYPESENSE_COLLECTION_PREFIX}products_${Date.now()}`;
  await typesenseClient.collections().create(getCollectionSchema(newCollectionName));
  logger.info({ newCollection: newCollectionName }, 'Created new Typesense collection');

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

  await typesenseClient.aliases().upsert(ALIAS_PRODUCTS, {
    collection_name: newCollectionName
  });

  logger.info({ alias: ALIAS_PRODUCTS, switchedTo: newCollectionName }, '✅ Alias switch complete!');
  await closeMongo();
  process.exit(0);
}

reindex().catch((err) => {
  logger.error({ err }, 'Re-index failed');
  process.exit(1);
});
