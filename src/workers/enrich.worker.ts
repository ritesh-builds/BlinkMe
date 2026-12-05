import { createKafkaConsumer, getKafkaProducer, TOPICS, CONSUMER_GROUPS } from '../bootstrap/kafka.js';
import { getDb } from '../bootstrap/database.js';
import { generateEnrichedTags } from '../ai/tagging/rules.js';
import { generateEmbedding } from '../features/search/embed-text.js';
import { filterTagsWithGuard } from '../ai/tagging/tag-guard.js';
import { logger } from '../bootstrap/logger.js';

export async function startEnrichWorker(): Promise<void> {
  const consumer = createKafkaConsumer(CONSUMER_GROUPS.ENRICH);
  await consumer.connect();
  await consumer.subscribe({ topic: TOPICS.ENRICH, fromBeginning: false });
  logger.info('🚀 Enrich Worker (qc-enrich) running');

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;
      const raw = message.value.toString();
      const payload = JSON.parse(raw);
      const attempt = (payload.retryCount || 0) + 1;

      try {
        const db = getDb();
        const { productId, title, category, brand, pack_size, tags: adminTags } = payload;

        let finalTags: string[] = [];

        // If admin already supplied tags for this title, skip LLM!
        if (adminTags && Array.isArray(adminTags) && adminTags.length > 0) {
          logger.info({ productId }, 'Admin tags provided: skipping LLM tag generation');
          finalTags = await filterTagsWithGuard(adminTags, title, category);
        } else {
          const res = await generateEnrichedTags(title, category, brand, pack_size);
          finalTags = res.allVerifiedTags;
        }

        // Generate dense vector embedding (1024-dim via BGE-M3)
        const embedText = `${title} | Brand: ${brand || 'Generic'} | Category: ${category} | ${finalTags.join(', ')}`;
        const vector = await generateEmbedding(embedText);

        // Update Mongo: status -> 'enriched'
        await db.collection('products').updateOne(
          { productId },
          {
            $set: {
              flat_search_tokens: finalTags,
              embedding: vector,
              status: 'enriched',
              updatedAt: new Date()
            }
          }
        );

        logger.info({ productId }, '2. Enrich Worker: Tags & Vector generated -> Mongo (status: enriched)');

        // Forward to products.index
        const producer = await getKafkaProducer();
        await producer.send({
          topic: TOPICS.INDEX,
          messages: [{
            key: productId,
            value: JSON.stringify({
              ...payload,
              flat_search_tokens: finalTags,
              embedding: vector
            })
          }]
        });
      } catch (err: any) {
        logger.error({ err: err.message, productId: payload.productId, attempt }, 'Enrich worker error');

        if (attempt >= 3) {
          // Send to Dead Letter Queue (DLQ) after 3 failures
          logger.warn({ productId: payload.productId }, 'Max retries reached: Routing to DLQ');
          const producer = await getKafkaProducer();
          await producer.send({
            topic: TOPICS.ENRICH_DLQ,
            messages: [{ key: payload.productId, value: JSON.stringify({ ...payload, error: err.message }) }]
          });
        }
      }
    }
  });
}

