import { closeMongo } from './database.js';
import { redis } from './redis.js';
import { logger } from './logger.js';

export function registerGracefulShutdown(cleanupFn?: () => Promise<void>): void {
  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'Graceful shutdown initiated');
    try {
      if (cleanupFn) await cleanupFn();
      await closeMongo();
      if (redis.status === 'ready') await redis.quit();
      logger.info('Cleaned up resources successfully');
      process.exit(0);
    } catch (err: any) {
      logger.error({ err: err.message }, 'Shutdown error');
      process.exit(1);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}
