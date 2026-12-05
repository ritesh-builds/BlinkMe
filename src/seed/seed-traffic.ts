import { connectMongo, getDb, closeMongo } from '../bootstrap/database.js';
import { redis, connectRedis } from '../bootstrap/redis.js';
import { logger } from '../bootstrap/logger.js';

const SAMPLE_SEARCHES = [
  { q: 'doodh', hits: 1, city: 'Delhi NCR' },
  { q: 'aaloo', hits: 1, city: 'Delhi NCR' },
  { q: 'बटाटा', hits: 1, city: 'Mumbai' },
  { q: 'curd', hits: 1, city: 'Bengaluru' },
  { q: 'amul butter', hits: 0, city: 'Delhi NCR' }, // Zero result
  { q: 'shimla mirch', hits: 0, city: 'Bengaluru' }, // Zero result
  { q: 'avocado', hits: 0, city: 'Mumbai' }, // Zero result
  { q: 'chai patti', hits: 1, city: 'Delhi NCR' },
  { q: 'maggi', hits: 1, city: 'Bengaluru' },
  { q: 'atta 5kg', hits: 1, city: 'Delhi NCR' }
];

async function seedTraffic(): Promise<void> {
  logger.info('🚦 Seeding traffic and analytics events...');
  await connectMongo();
  await connectRedis();

  const db = getDb();
  const todayStr = new Date().toISOString().split('T')[0];

  for (const s of SAMPLE_SEARCHES) {
    const isZero = s.hits === 0;

    // Daily counter in Mongo
    await db.collection('stats_daily').updateOne(
      { date: todayStr, city: s.city },
      {
        $inc: {
          searches: 1,
          zeroResults: isZero ? 1 : 0,
          clicks: isZero ? 0 : 1
        }
      },
      { upsert: true }
    );

    // Redis counters
    if (isZero) {
      await redis.zincrby('zero_searches', Math.floor(Math.random() * 5) + 1, s.q);
    } else {
      await redis.zincrby('searches:top:today', Math.floor(Math.random() * 10) + 1, s.q);
    }

    // Live search ticker
    await redis.lpush('searches:live', JSON.stringify({
      query: s.q,
      storeId: 'store_delhi_south_01',
      hitsCount: s.hits,
      time: new Date().toLocaleTimeString('en-IN')
    }));
  }

  // Set visitor count in HyperLogLog
  for (let i = 0; i < 45; i++) {
    await redis.pfadd(`visitors:${todayStr}`, `shopper_${i}`);
  }

  logger.info('🎉 Traffic seeded! Admin dashboard will now show live KPIs.');
  await closeMongo();
  process.exit(0);
}

seedTraffic();

