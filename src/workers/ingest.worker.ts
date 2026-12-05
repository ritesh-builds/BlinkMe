import { createKafkaConsumer, getKafkaProducer, TOPICS, CONSUMER_GROUPS } from '../bootstrap/kafka.js';
import { getDb } from '../bootstrap/database.js';
import { logger } from '../bootstrap/logger.js';

export async function startIngestWorker(): Promise<void> {
  const consumer = createKafkaConsumer(CONSUMER_GROUPS.INGEST);
  await consumer.connect();
  await consumer.subscribe({ topic: TOPICS.INGEST, fromBeginning: false });
  logger.info('🚀 Ingest Worker (qc-ingest) running');

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;
      const raw = message.value.toString();

      try {
        const payload = JSON.parse(raw);
        const db = getDb();

        // 1. Write product to Mongo with status 'pending'
        await db.collection('products').updateOne(
          { productId: payload.productId },
          {
            $set: {
              productId: payload.productId,
              title: payload.title,
              pack_size: payload.pack_size || 'Standard',
              brand: payload.brand || 'Generic',
              category: payload.category,
              aisle: payload.category,
              price: Number(payload.price),
              admin_tags: payload.tags || [],
              available_store_ids: payload.assigned_store_ids || ['store_delhi_south_01', 'store_blr_koramangala_04', 'store_mum_andheri_02'],
              status: 'pending',
              createdAt: new Date(),
              updatedAt: new Date()
            }
          },
          { upsert: true }
        );

        logger.info({ productId: payload.productId }, '1. Ingest Worker: Saved to Mongo (status: pending)');

        // 2. Publish to products.enrich topic
        const producer = await getKafkaProducer();
        await producer.send({
          topic: TOPICS.ENRICH,
          messages: [{ key: payload.productId, value: JSON.stringify(payload) }]
        });
      } catch (err: any) {
        logger.error({ err: err.message }, 'Ingest worker processing error');
      }
    }
  });
}

