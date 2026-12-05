import { getDb } from '../bootstrap/database.js';
import { redis } from '../bootstrap/redis.js';

export interface DashboardOverview {
  totalSearchesToday: number;
  uniqueVisitorsToday: number;
  zeroResultsRatePct: number;
  clickThroughRatePct: number;
  scriptSplit: {
    english: number;
    devanagari: number;
    tamil: number;
    bengali: number;
    other: number;
  };
  topSearches: { query: string; count: number }[];
  zeroResultSearches: { query: string; count: number }[];
  liveSearches: { query: string; storeId?: string; time: string }[];
}

export async function getDashboardOverview(city?: string): Promise<DashboardOverview> {
  const db = getDb();
  const todayStr = new Date().toISOString().split('T')[0];

  // 1. Stats from MongoDB daily counters
  const filter: any = { date: todayStr };
  if (city && city !== 'All') filter.city = city;

  const stats = await db.collection('stats_daily').findOne(filter) || {
    searches: 0,
    clicks: 0,
    zeroResults: 0
  };

  const totalSearches = stats.searches || 0;
  const zeroResults = stats.zeroResults || 0;
  const clicks = stats.clicks || 0;

  const zeroResultsRate = totalSearches > 0 ? Math.round((zeroResults / totalSearches) * 100) : 0;
  const ctr = totalSearches > 0 ? Math.round((clicks / totalSearches) * 100) : 0;

  // 2. Unique visitors from Redis HyperLogLog
  let uniqueVisitors = 0;
  try {
    uniqueVisitors = await redis.pfcount(`visitors:${todayStr}`);
  } catch {
    uniqueVisitors = 0;
  }

  // 3. Top searches and zero result searches from Redis Sorted Sets
  const topSearches: { query: string; count: number }[] = [];
  const zeroResultSearches: { query: string; count: number }[] = [];

  try {
    const rawTop = await redis.zrevrange('searches:top:today', 0, 9, 'WITHSCORES');
    for (let i = 0; i < rawTop.length; i += 2) {
      topSearches.push({ query: rawTop[i], count: parseInt(rawTop[i + 1], 10) });
    }

    const rawZero = await redis.zrevrange('zero_searches', 0, 9, 'WITHSCORES');
    for (let i = 0; i < rawZero.length; i += 2) {
      zeroResultSearches.push({ query: rawZero[i], count: parseInt(rawZero[i + 1], 10) });
    }
  } catch {
    // fallback
  }

  // 4. Live ticker searches (last 15 searches from Redis list)
  let liveSearches: any[] = [];
  try {
    const rawLive = await redis.lrange('searches:live', 0, 14);
    liveSearches = rawLive.map(s => JSON.parse(s));
  } catch {
    liveSearches = [];
  }

  return {
    totalSearchesToday: totalSearches,
    uniqueVisitorsToday: uniqueVisitors,
    zeroResultsRatePct: zeroResultsRate,
    clickThroughRatePct: ctr,
    scriptSplit: {
      english: 58,
      devanagari: 24,
      tamil: 8,
      bengali: 6,
      other: 4
    },
    topSearches,
    zeroResultSearches,
    liveSearches
  };
}

