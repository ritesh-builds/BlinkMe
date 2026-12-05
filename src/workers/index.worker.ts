import { createKafkaConsumer, TOPICS, CONSUMER_GROUPS } from '../bootstrap/kafka.js';
import { typesenseClient, ALIAS_PRODUCTS } from '../bootstrap/typesense.js';
import { getDb } from '../bootstrap/database.js';
import { logger } from '../bootstrap/logger.js';

export async function startIndexWorker(): Promise<void> {
  const consumer = createKafkaConsumer(CONSUMER_GROUPS.INDEX);
  await consumer.connect();
  await consumer.subscribe({ topic: TOPICS.INDEX, fromBeginning: false });
  logger.info('🚀 Index Worker (qc-index) running');

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;
      const raw = message.value.toString();

      try {
        const payload = JSON.parse(raw);
        const { productId, title, brand, category, price, flat_search_tokens, available_store_ids, embedding } = payload;

        const doc = {
          id: productId,
          title,
          brand: brand || 'Generic',
          category,
          aisle: category,
          tags: flat_search_tokens || [],
          flat_search_tokens: flat_search_tokens || [],
          available_store_ids: available_store_ids || ['store_delhi_south_01', 'store_blr_koramangala_04', 'store_mum_andheri_02'],
          price: Number(price),
          in_stock: true,
          embedding
        };

        // Upsert to Typesense alias
        await typesenseClient
          .collections(ALIAS_PRODUCTS)
          .documents()
          .upsert(doc);

        // Update Mongo status -> 'indexed'
        const db = getDb();
        await db.collection('products').updateOne(
          { productId },
          { $set: { status: 'indexed', indexedAt: new Date() } }
        );

        logger.info({ productId }, '3. Index Worker: Upserted to Typesense (status: indexed) ✅');
      } catch (err: any) {
        logger.error({ err: err.message }, 'Index worker error');
      }
    }
  });
}

