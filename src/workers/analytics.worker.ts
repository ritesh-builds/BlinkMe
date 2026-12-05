import { createKafkaConsumer, TOPICS, CONSUMER_GROUPS } from '../bootstrap/kafka.js';
import { getDb } from '../bootstrap/database.js';
import { redis } from '../bootstrap/redis.js';
import { recordTagCandidate } from '../analytics/suggestions.js';
import { logger } from '../bootstrap/logger.js';

export async function startAnalyticsWorker(): Promise<void> {
  const consumer = createKafkaConsumer(CONSUMER_GROUPS.ANALYTICS);
  await consumer.connect();
  await consumer.subscribe({ topic: TOPICS.SEARCH_EVENTS, fromBeginning: false });
  logger.info('🚀 Analytics Worker (qc-analytics) running');

  await consumer.run({
    eachMessage: async ({ message }) => {
      if (!message.value) return;
      const raw = message.value.toString();

      try {
        const event = JSON.parse(raw);
        const db = getDb();
        const todayStr = (event.timestamp || new Date().toISOString()).split('T')[0];
        const city = event.city || 'All';

        // 1. Raw event stored in MongoDB
        await db.collection('events_raw').insertOne({
          ...event,
          receivedAt: new Date()
        });

        // 2. Daily Counter Rollup in Mongo (stats_daily)
        const incFields: any = { searches: 1 };
        if (event.hitsCount === 0) incFields.zeroResults = 1;
        if (event.type === 'click' || event.type === 'add_to_cart') incFields.clicks = 1;

        await db.collection('stats_daily').updateOne(
          { date: todayStr, city },
          { $inc: incFields },
          { upsert: true }
        );

        // 3. Redis Unique Visitors (HyperLogLog)
        if (event.shopperId) {
          await redis.pfadd(`visitors:${todayStr}`, event.shopperId);
        }

        // 4. Redis Live Search Ticker
        await redis.lpush('searches:live', JSON.stringify({
          query: event.query,
          storeId: event.storeId,
          hitsCount: event.hitsCount,
          time: new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' })
        }));
        await redis.ltrim('searches:live', 0, 49);

        // 5. AI Suggested Tag Candidate:
        // If matched by vector (semantic hit, no exact keyword match)
        if (event.matchedBy === 'vector' && event.query) {
          await recordTagCandidate({
            query: event.query,
            productId: event.topHitId || 'prod_sample',
            productTitle: event.topHitTitle || event.query,
            category: 'Grocery',
            shopperId: event.shopperId
          });
        }
      } catch (err: any) {
        logger.error({ err: err.message }, 'Analytics worker error');
      }
    }
  });
}

