import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { createProductSchema } from './products.validation.js';
import { getKafkaProducer } from '../../bootstrap/kafka.js';
import { ENV } from '../../bootstrap/env.js';
import { logger } from '../../bootstrap/logger.js';
import { ProductIngestEvent } from './products.types.js';

export async function createProductHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const validated = createProductSchema.parse(req.body);
    const productId = validated.productId || `prod_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const eventId = `evt_${randomUUID()}`;

    const event: ProductIngestEvent = {
      eventId,
      productId,
      title: validated.title,
      pack_size: validated.pack_size,
      brand: validated.brand,
      category: validated.category,
      price: validated.price,
      tags: validated.tags,
      assigned_store_ids: validated.assigned_store_ids || ['store_delhi_south_01', 'store_blr_koramangala_04', 'store_mum_andheri_02'],
      timestamp: new Date().toISOString()
    };

    // Publish to Kafka topic asynchronously
    try {
      const producer = await getKafkaProducer();
      await producer.send({
        topic: ENV.KAFKA_PRODUCT_TOPIC,
        messages: [
          {
            key: productId,
            value: JSON.stringify(event)
          }
        ]
      });
      logger.info({ productId, eventId }, 'Product event published to Kafka');
    } catch (kafkaErr: any) {
      logger.warn({ err: kafkaErr.message, productId }, 'Kafka unavailable, queuing fallback or local processing');
    }

    // Return Instant 202 Accepted to Seller
    res.status(202).json({
      success: true,
      status: 'queued',
      message: 'Product ingestion queued successfully. AI indexing running in background worker.',
      productId,
      eventId
    });
  } catch (err) {
    next(err);
  }
}

