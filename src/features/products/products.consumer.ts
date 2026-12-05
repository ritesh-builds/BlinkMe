import { createKafkaConsumer } from '../../bootstrap/kafka.js';
import { redis } from '../../bootstrap/redis.js';
import { typesenseClient } from '../../bootstrap/typesense.js';
import { ProductModel } from './products.model.js';
import { generateIndicTags } from '../ai/tags.js';
import { sanitizeAndValidateTags } from '../ai/tag-rules.check.js';
import { buildProductEmbedText, generateEmbedding } from '../search/embed-text.js';
import { ProductIngestEvent } from './products.types.js';
import { ENV } from '../../bootstrap/env.js';
import { logger } from '../../bootstrap/logger.js';

export async function startProductsConsumer(): Promise<void> {
  const consumer = createKafkaConsumer();

  await consumer.connect();
  await consumer.subscribe({ topic: ENV.KAFKA_PRODUCT_TOPIC, fromBeginning: false });
  logger.info({ topic: ENV.KAFKA_PRODUCT_TOPIC }, 'Products Kafka Consumer running & subscribed');

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;

      const raw = message.value.toString();
      try {
        const event: ProductIngestEvent = JSON.parse(raw);
        await processProductIngestEvent(event);
      } catch (err: any) {
        logger.error({ err: err.message, raw }, 'Failed to process Kafka product event');
      }
    }
  });
}

export async function processProductIngestEvent(event: ProductIngestEvent): Promise<void> {
  const { productId, title, category, brand = 'Generic', pack_size = 'Standard', price } = event;
  logger.info({ productId, title }, 'Processing product ingestion event');

  // 1. Tag Resolution: Check if tags already supplied or need AI generation
  let tagsResult;
  if (event.tags && event.tags.length > 0) {
    tagsResult = sanitizeAndValidateTags({ romanized: event.tags }, category);
  } else {
    tagsResult = await generateIndicTags(title, category);
  }

  // 2. Vector Generation: Concatenate text and embed with BGE-M3 (1024-dim)
  const embedText = buildProductEmbedText({
    title,
    brand,
    category,
    flat_search_tokens: tagsResult.flat_search_tokens
  });
  const vector = await generateEmbedding(embedText);

  const assignedStores = event.assigned_store_ids && event.assigned_store_ids.length > 0
    ? event.assigned_store_ids
    : ['store_delhi_south_01', 'store_blr_koramangala_04', 'store_mum_andheri_02'];

  const inventoryMap: Record<string, { stock: number; is_available: boolean }> = {};
  assignedStores.forEach(sId => {
    inventoryMap[sId] = { stock: 25, is_available: true };
  });

  // ==========================================
  // STRICT STORAGE WRITE ORDER: 4a -> 4b -> 4c
  // ==========================================

  // 4a. Write to Redis (Hot Cache & Vector Buffer)
  try {
    const redisKey = `prod:${productId}`;
    const redisVecKey = `prod:vec:${productId}`;

    await redis.set(
      redisKey,
      JSON.stringify({
        productId,
        title,
        price,
        category,
        brand,
        tokens: tagsResult.flat_search_tokens.slice(0, 10),
        stores: assignedStores
      }),
      'EX',
      86400 // 24hr TTL
    );

    // Cache vector for fast memory similarity lookup
    await redis.set(redisVecKey, JSON.stringify(vector), 'EX', 86400);
    logger.info({ productId }, '4a. Persisted to Redis Hot Cache');
  } catch (redisErr: any) {
    logger.warn({ err: redisErr.message }, '4a. Redis write warning');
  }

  // 4b. Write to MongoDB (Single Source of Truth - SSOT)
  try {
    await ProductModel.findOneAndUpdate(
      { productId },
      {
        productId,
        title,
        pack_size,
        brand,
        category,
        price,
        tags: tagsResult,
        flat_search_tokens: tagsResult.flat_search_tokens,
        embedding: vector,
        inventory: inventoryMap,
        available_store_ids: assignedStores,
        is_active: true
      },
      { upsert: true, new: true }
    );
    logger.info({ productId }, '4b. Persisted to MongoDB (SSOT)');
  } catch (mongoErr: any) {
    logger.error({ err: mongoErr.message }, '4b. MongoDB persistence error');
    throw mongoErr;
  }

  // 4c. Index into Typesense (Hybrid Search Engine)
  try {
    const typesenseDoc = {
      id: productId,
      title,
      brand,
      category,
      flat_search_tokens: tagsResult.flat_search_tokens,
      available_store_ids: assignedStores,
      price: Number(price),
      in_stock: true,
      embedding: vector
    };

    await typesenseClient
      .collections(ENV.TYPESENSE_COLLECTION)
      .documents()
      .upsert(typesenseDoc);

    logger.info({ productId }, '4c. Indexed in Typesense (Full-Text + Vector)');
  } catch (typesenseErr: any) {
    logger.warn({ err: typesenseErr.message }, '4c. Typesense index warning');
  }

  logger.info({ productId }, 'Product ingestion pipeline complete: 4a -> 4b -> 4c');
}

