/**
 * Curated Grocery Knowledge Base (KB)
 * Pre-approved common staple grocery terms across 12 Indian languages & English.
 * Any tag found in this KB is automatically approved without needing LLM guard check.
 */

export const CURATED_GROCERY_KB = new Set([
  // English staples
  'milk', 'potato', 'onion', 'tomato', 'curd', 'bread', 'butter', 'paneer', 'cheese',
  'egg', 'tea', 'coffee', 'sugar', 'salt', 'rice', 'wheat', 'atta', 'dal', 'oil',
  'ghee', 'biscuit', 'chips', 'noodles', 'soap', 'shampoo', 'toothpaste', 'juice',

  // Hindi / Hinglish
  'doodh', 'dudh', 'aaloo', 'aloo', 'pyaz', 'tamatar', 'dahi', 'makhan', 'chini',
  'namak', 'chawal', 'aata', 'daal', 'tel', 'biskut', 'chai', 'patti', 'haldi',
  'mirch', 'dhaniya', 'jeera', 'garam masala', 'besan', 'maida', 'sooji', 'poha',

  // Marathi / Marathlish
  'batata', 'kanda', 'lasun', 'tandul', 'sakhar', 'lonche', 'pohe',

  // Bengali / Banglish
  'alu', 'peyaj', 'mishti', 'maach', 'mangsho',

  // Tamil / Tanglish
  'paal', 'urulaikizhangu', 'vengayam', 'thakkali', 'thayir', 'arisi', 'uppu',

  // Telugu
  'paalu', 'bangaladumpa', 'ullipayalu', 'perugu', 'biyyam',

  // Kannada
  'haalu', 'alugadde', 'eerulli', 'mosaru', 'akki',

  // Gujarati
  'bataka', 'dungri', 'cha'
]);

export function isCuratedKBWord(word: string): boolean {
  return CURATED_GROCERY_KB.has(word.toLowerCase().trim());
}

