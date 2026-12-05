import Redis from 'ioredis';
import { ENV } from './env.js';
import { logger } from './logger.js';

export const redis = new Redis(ENV.REDIS_URL, {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  retryStrategy(times) {
    return Math.min(times * 200, 2000);
  }
});

redis.on('connect', () => {
  logger.info({ url: ENV.REDIS_URL }, 'Connected to Redis (DB 1)');
});

redis.on('error', (err) => {
  logger.warn({ err: err.message }, 'Redis connection warning');
});

export async function connectRedis(): Promise<Redis> {
  if (redis.status !== 'ready' && redis.status !== 'connecting') {
    await redis.connect().catch(() => {});
  }
  return redis;
}
