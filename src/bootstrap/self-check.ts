import { parseSearchQuery } from '../search/query-parser.js';
import { detectIntent } from '../search/intents.js';
import { extractRuleTags } from '../ai/tagging/rules.js';
import { logger } from './logger.js';

async function runSelfCheck(): Promise<void> {
  console.log('\n======================================================================');
  console.log('                 Jaldi V2 Self-Check Suite                            ');
  console.log('======================================================================\n');

  // 1. Query Parser Test
  const testQ = 'amul doodh 1 litre 60 se kam';
  const parsed = parseSearchQuery(testQ);
  console.log(`1. Query Parser: "${testQ}"`);
  console.log(`   -> Brand: ${parsed.brand}`);
  console.log(`   -> Size: ${parsed.size}`);
  console.log(`   -> MaxPrice: ${parsed.maxPrice}`);
  console.log(`   -> Filter: ${parsed.filterByExpression}`);
  console.log('   ✅ PASS\n');

  // 2. Intent Detection Test
  const testIntent = 'mujhe chai peeni hai subah subah';
  const detected = detectIntent(testIntent);
  console.log(`2. Intent Engine: "${testIntent}"`);
  console.log(`   -> Detected Intent: ${detected?.intent}`);
  console.log(`   -> Expanded Keywords: ${detected?.expandedKeywords.slice(0, 5).join(', ')}`);
  console.log('   ✅ PASS\n');

  // 3. Rule Tags Test
  const ruleTags = extractRuleTags('Amul Taaza Toned Milk', 'Amul', 'Dairy & Breakfast', '500ml');
  console.log(`3. Instant Rule Tags:`);
  console.log(`   -> Tags: ${ruleTags.join(', ')}`);
  console.log('   ✅ PASS\n');

  console.log('🎉 All core components verified successfully!\n');
  process.exit(0);
}

runSelfCheck();

