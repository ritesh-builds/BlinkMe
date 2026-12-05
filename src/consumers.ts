import { connectMongo } from './bootstrap/database.js';
import { connectRedis } from './bootstrap/redis.js';
import { ensureTypesenseCollection } from './bootstrap/typesense.js';
import { startProductsConsumer } from './features/products/products.consumer.js';
import { registerGracefulShutdown } from './bootstrap/shutdown.js';
import { logger } from './bootstrap/logger.js';

async function bootstrapConsumer(): Promise<void> {
  logger.info('⚙️ Starting BlinkMe Kafka Worker Pool...');

  await connectMongo();
  await connectRedis();
  await ensureTypesenseCollection();

  await startProductsConsumer();

  registerGracefulShutdown();
}

bootstrapConsumer().catch((err) => {
  logger.error({ err }, 'Fatal error in Kafka Worker Pool');
  process.exit(1);
});

