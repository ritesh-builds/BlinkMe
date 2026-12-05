import { executeSearch } from './search.service.js';
import { connectMongo, closeMongo } from '../bootstrap/database.js';
import { connectRedis } from '../bootstrap/redis.js';
import { ensureTypesenseCollection } from '../bootstrap/typesense.js';
import { logger } from '../bootstrap/logger.js';

interface TestCase {
  query: string;
  type: string;
  expectedProductId: string;
}

const TEST_CASES: TestCase[] = [
  // Multilingual Milk Cases
  { query: 'दूध', type: 'Hindi Script', expectedProductId: 'prod_amul_milk_500ml' },
  { query: 'doodh', type: 'Hinglish', expectedProductId: 'prod_amul_milk_500ml' },
  { query: 'பால்', type: 'Tamil Script', expectedProductId: 'prod_amul_milk_500ml' },
  { query: 'paal', type: 'Tanglish', expectedProductId: 'prod_amul_milk_500ml' },
  { query: 'milk', type: 'English', expectedProductId: 'prod_amul_milk_500ml' },
  { query: 'milkk', type: 'Mobile Typo', expectedProductId: 'prod_amul_milk_500ml' },

  // Multilingual Potato Cases
  { query: 'aaloo', type: 'Hinglish', expectedProductId: 'prod_potato_1kg' },
  { query: 'बटाटा', type: 'Marathi Script', expectedProductId: 'prod_potato_1kg' },
  { query: 'batata', type: 'Marathlish', expectedProductId: 'prod_potato_1kg' },
  { query: 'আলু', type: 'Bengali Script', expectedProductId: 'prod_potato_1kg' },
  { query: 'potatto', type: 'Mobile Typo', expectedProductId: 'prod_potato_1kg' },

  // Natural Language Intent Search
  { query: 'mujhe chai peeni hai', type: 'Intent Search', expectedProductId: 'prod_wagh_bakri_tea_500g' },

  // Conversational Filter Query
  { query: 'amul doodh 60 se kam', type: 'Parsed Filters', expectedProductId: 'prod_amul_milk_500ml' }
];

async function runEval(): Promise<void> {
  console.log('\n======================================================================');
  console.log('         Jaldi V2: Search Quality & Hit@1 Evaluation Report          ');
  console.log('======================================================================\n');

  await connectMongo();
  await connectRedis();
  await ensureTypesenseCollection();

  let passed = 0;

  for (const tc of TEST_CASES) {
    try {
      const res = await executeSearch({
        q: tc.query,
        storeId: 'store_delhi_south_01'
      });

      const topHit = res.hits?.[0]?.document;
      const topHitId = topHit?.id || 'NONE';
      const isSuccess = topHitId === tc.expectedProductId;

      if (isSuccess) {
        passed++;
        console.log(`✅ [${tc.type.padEnd(16)}] "${tc.query.padEnd(24)}" -> Matched: ${topHit?.title}`);
      } else {
        console.log(`❌ [${tc.type.padEnd(16)}] "${tc.query.padEnd(24)}" -> Expected: ${tc.expectedProductId}, Got: ${topHitId} (${topHit?.title || 'No hit'})`);
      }
    } catch (err: any) {
      console.log(`⚠️  [${tc.type.padEnd(16)}] "${tc.query}" -> Error: ${err.message}`);
    }
  }

  const pct = Math.round((passed / TEST_CASES.length) * 100);
  console.log('\n======================================================================');
  console.log(`🎯 Quality Score: ${passed}/${TEST_CASES.length} passed (${pct}% Hit@1 Accuracy)`);
  console.log('======================================================================\n');

  await closeMongo();
  process.exit(0);
}

runEval();

