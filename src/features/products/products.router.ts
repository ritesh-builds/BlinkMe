import { Router, Request, Response, NextFunction } from 'express';
import { createProductHandler } from './products.controller.js';
import { ProductModel } from './products.model.js';
import { getKafkaProducer } from '../../bootstrap/kafka.js';
import { ENV } from '../../bootstrap/env.js';

export const productsRouter = Router();

// Ingestion endpoint (instant 202)
productsRouter.post('/', createProductHandler);

// Retag / Re-embed specific product endpoint
productsRouter.post('/:id/retag', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const product = await ProductModel.findOne({ productId: id });

    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    const producer = await getKafkaProducer();
    await producer.send({
      topic: ENV.KAFKA_PRODUCT_TOPIC,
      messages: [
        {
          key: product.productId,
          value: JSON.stringify({
            eventId: `retag_${Date.now()}`,
            productId: product.productId,
            title: product.title,
            pack_size: product.pack_size,
            brand: product.brand,
            category: product.category,
            price: product.price,
            tags: undefined, // Force AI generation
            assigned_store_ids: product.available_store_ids,
            timestamp: new Date().toISOString()
          })
        }
      ]
    });

    res.status(202).json({
      success: true,
      status: 'queued',
      message: `Retag event queued for product ${id}`
    });
  } catch (err) {
    next(err);
  }
});

