import { executeSearch } from '../src/search/search.service.js';
import { connectMongo, closeMongo } from '../src/bootstrap/database.js';
import { connectRedis } from '../src/bootstrap/redis.js';
import { ensureTypesenseCollection } from '../src/bootstrap/typesense.js';
import { logger } from '../src/bootstrap/logger.js';

const EVAL_CASES = [
  { query: 'aaloo',                    language: 'Hinglish',       expectedProductId: 'prod_potato_1kg' },
  { query: 'बटाटा',                    language: 'Marathi',        expectedProductId: 'prod_potato_1kg' },
  { query: 'আলু',                      language: 'Bengali',        expectedProductId: 'prod_potato_1kg' },
  { query: 'urulaikizhangu',           language: 'Tanglish',       expectedProductId: 'prod_potato_1kg' },
  { query: 'potatto',                  language: 'Typo',           expectedProductId: 'prod_potato_1kg' },
  { query: 'दूध',                      language: 'Hindi',          expectedProductId: 'prod_amul_milk_500ml' },
  { query: 'doodh',                    language: 'Hinglish',       expectedProductId: 'prod_amul_milk_500ml' },
  { query: 'பால்',                     language: 'Tamil',          expectedProductId: 'prod_amul_milk_500ml' },
  { query: 'milkk',                    language: 'Typo',           expectedProductId: 'prod_amul_milk_500ml' },
  { query: 'कांदा',                    language: 'Marathi',        expectedProductId: 'prod_onion_1kg' },
  { query: 'kanda',                    language: 'Marathlish',     expectedProductId: 'prod_onion_1kg' },
  { query: 'dahi',                     language: 'Hindi',          expectedProductId: 'prod_amul_masti_dahi_400g' },
  { query: 'curd',                     language: 'English',        expectedProductId: 'prod_amul_masti_dahi_400g' }
];

async function runEvaluation(): Promise<void> {
  await connectMongo();
  await connectRedis();
  await ensureTypesenseCollection();

  let hits = 0;
  console.log('\n=======================================================================');
  console.log('         Jaldi V2 Pan-Indic Search Benchmark (Hit@1)                  ');
  console.log('=======================================================================\n');

  for (const tc of EVAL_CASES) {
    try {
      const res = await executeSearch({ q: tc.query, storeId: 'store_delhi_south_01' });
      const topHit = res.hits?.[0]?.document;
      const topId = topHit?.id || 'NONE';
      const isHit = topId === tc.expectedProductId;
      if (isHit) hits++;

      const icon = isHit ? '✅' : '❌';
      console.log(`${icon} [${tc.language.padEnd(12)}] "${tc.query.padEnd(16)}" -> ${topHit?.title || 'No hits'}`);
    } catch (err: any) {
      console.log(`⚠️  [${tc.language.padEnd(12)}] "${tc.query}" -> Error: ${err.message}`);
    }
  }

  const pct = Math.round((hits / EVAL_CASES.length) * 100);
  console.log(`\n🎯 Result: ${hits}/${EVAL_CASES.length} passed (${pct}% Hit@1 Accuracy)\n`);

  await closeMongo();
  process.exit(0);
}

runEvaluation().catch((err) => {
  logger.error({ err }, 'Eval failed');
  process.exit(1);
});
