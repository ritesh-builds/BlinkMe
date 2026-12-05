import { buildApp } from './app.js';
import { ENV } from './bootstrap/env.js';
import { logger } from './bootstrap/logger.js';
import { connectMongo } from './bootstrap/database.js';
import { connectRedis } from './bootstrap/redis.js';
import { ensureTypesenseCollection } from './bootstrap/typesense.js';
import { ensureKafkaTopics } from './bootstrap/kafka.js';
import { checkOllamaHealth } from './bootstrap/ollama.js';
import { startIngestWorker } from './workers/ingest.worker.js';
import { startEnrichWorker } from './workers/enrich.worker.js';
import { startIndexWorker } from './workers/index.worker.js';
import { startAnalyticsWorker } from './workers/analytics.worker.js';
import { registerGracefulShutdown } from './bootstrap/shutdown.js';

async function bootstrapServer(): Promise<void> {
  logger.info('🚀 Starting BlinkMe Quick Commerce Engine...');

  // 1. Build and start HTTP server immediately (sub-second fast startup)
  const app = await buildApp();

  await app.listen({
    port: ENV.PORT,
    host: '0.0.0.0'
  });

  logger.info(`✨ BlinkMe API & Pages listening on http://localhost:${ENV.PORT}`);
  logger.info(`🛒 Shop Search:   http://localhost:${ENV.PORT}/`);
  logger.info(`⚙️ Admin Center:  http://localhost:${ENV.PORT}/admin.html`);

  // 2. Initialize DB & Kafka connections asynchronously in background
  (async () => {
    await connectMongo().catch(err => logger.warn({ err: err.message }, 'MongoDB connection waiting/deferred'));
    await connectRedis().catch(err => logger.warn({ err: err.message }, 'Redis connection waiting/deferred'));
    await ensureTypesenseCollection().catch(err => logger.warn({ err: err.message }, 'Typesense connection waiting/deferred'));
    await ensureKafkaTopics().catch(err => logger.warn({ err: err.message }, 'Kafka connection waiting/deferred'));
    await checkOllamaHealth().catch(() => {});

    // Start Kafka Workers
    startIngestWorker().catch(err => logger.warn({ err: err.message }, 'Ingest worker offline'));
    startEnrichWorker().catch(err => logger.warn({ err: err.message }, 'Enrich worker offline'));
    startIndexWorker().catch(err => logger.warn({ err: err.message }, 'Index worker offline'));
    startAnalyticsWorker().catch(err => logger.warn({ err: err.message }, 'Analytics worker offline'));
  })().catch(err => logger.warn({ err: err.message }, 'Background services init warning'));

  registerGracefulShutdown(async () => {
    await app.close();
  });
}

bootstrapServer().catch((err) => {
  logger.error({ err }, 'Fatal error during server startup');
  process.exit(1);
});
