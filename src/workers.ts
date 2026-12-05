import { connectMongo } from './bootstrap/database.js';
import { connectRedis } from './bootstrap/redis.js';
import { ensureTypesenseCollection } from './bootstrap/typesense.js';
import { ensureKafkaTopics } from './bootstrap/kafka.js';
import { startIngestWorker } from './workers/ingest.worker.js';
import { startEnrichWorker } from './workers/enrich.worker.js';
import { startIndexWorker } from './workers/index.worker.js';
import { startAnalyticsWorker } from './workers/analytics.worker.js';
import { registerGracefulShutdown } from './bootstrap/shutdown.js';
import { logger } from './bootstrap/logger.js';

async function bootstrapWorkers(): Promise<void> {
  logger.info('⚙️ Bootstrapping Jaldi V2 Kafka Workers...');

  await connectMongo();
  await connectRedis();
  await ensureTypesenseCollection();
  await ensureKafkaTopics();

  const roles = (process.env.WORKER_ROLES || 'all').split(',').map(r => r.trim().toLowerCase());

  if (roles.includes('all') || roles.includes('ingest')) {
    startIngestWorker().catch(err => logger.error({ err }, 'Ingest worker failure'));
  }
  if (roles.includes('all') || roles.includes('enrich')) {
    startEnrichWorker().catch(err => logger.error({ err }, 'Enrich worker failure'));
  }
  if (roles.includes('all') || roles.includes('index')) {
    startIndexWorker().catch(err => logger.error({ err }, 'Index worker failure'));
  }
  if (roles.includes('all') || roles.includes('analytics')) {
    startAnalyticsWorker().catch(err => logger.error({ err }, 'Analytics worker failure'));
  }

  logger.info({ activeRoles: roles }, 'Workers pool initialized');
  registerGracefulShutdown();
}

bootstrapWorkers().catch((err) => {
  logger.error({ err }, 'Fatal error starting workers');
  process.exit(1);
});

