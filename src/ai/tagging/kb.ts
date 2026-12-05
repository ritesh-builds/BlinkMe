/**
 * Curated Grocery Knowledge Base (KB)
 * Pre-approved common staple grocery terms across Indian languages, Hinglish, and common spellings.
 * Any tag found in this KB is automatically approved without needing an LLM judge roundtrip.
 */

export const CURATED_GROCERY_KB = new Set([
  // English staples & common catalog categories/items
  'milk', 'toned milk', 'full cream milk', 'potato', 'onion', 'tomato', 'curd', 'bread',
  'brown bread', 'white bread', 'butter', 'paneer', 'cottage cheese', 'cheese', 'egg', 'eggs',
  'tea', 'coffee', 'sugar', 'salt', 'rice', 'basmati', 'basmati rice', 'wheat', 'wheat flour',
  'atta', 'dal', 'oil', 'cooking oil', 'sunflower oil', 'mustard oil', 'ghee', 'biscuit',
  'biscuits', 'cookies', 'chips', 'noodles', 'soap', 'shampoo', 'toothpaste', 'juice',
  'ginger', 'garlic', 'lemon', 'coriander', 'spinach', 'cauliflower', 'cabbage', 'carrot',
  'cucumber', 'capsicum', 'brinjal', 'lady finger', 'okra', 'bottle gourd', 'bitter gourd',
  'pumpkin', 'green peas', 'beans', 'radish', 'beetroot', 'sweet corn', 'banana', 'apple',
  'orange', 'mango', 'papaya', 'watermelon', 'pomegranate', 'guava', 'pineapple', 'grapes',
  'buttermilk', 'lassi', 'rusk', 'toast', 'maggi', 'oats', 'poha', 'cashew', 'almonds', 'raisins',

  // Hindi / Hinglish & common spelling variants
  'doodh', 'dudh', 'dood', 'aaloo', 'aloo', 'aalo', 'aalu', 'pyaz', 'pyaj', 'tamatar', 'tamato',
  'dahi', 'makhan', 'chini', 'cheeni', 'shakkar', 'namak', 'chawal', 'basmati chawal', 'aata',
  'daal', 'tel', 'sarson tel', 'biskut', 'chai', 'patti', 'chai patti', 'haldi', 'mirch',
  'hari mirch', 'lal mirch', 'mirchi', 'dhaniya', 'dhaniya powder', 'jeera', 'garam masala',
  'besan', 'maida', 'sooji', 'rava', 'poha', 'adrak', 'lahsun', 'nimbu', 'palak', 'gobi',
  'phool gobhi', 'patta gobhi', 'gajar', 'kheera', 'shimla mirch', 'baingan', 'bhindi',
  'lauki', 'doodhi', 'karela', 'kaddu', 'matar', 'mooli', 'chukandar', 'makka', 'kadi patta',
  'kela', 'seb', 'santra', 'narangi', 'mosambi', 'aam', 'papita', 'tarbooz', 'anar', 'amrood',
  'ananas', 'angoor', 'chaas', 'mattha', 'anda', 'toor dal', 'arhar dal', 'moong dal',
  'chana dal', 'masoor dal', 'urad dal', 'rajma', 'chole', 'hing', 'rai', 'kali mirch',
  'kaju', 'badam', 'kishmish', 'khajoor', 'makhana', 'moongphali', 'murmura', 'bhuna chana',

  // Marathi / Marathlish
  'batata', 'kanda', 'lasun', 'tandul', 'sakhar', 'lonche', 'pohe',

  // Bengali / Banglish
  'alu', 'peyaj', 'mishti', 'mishti doi', 'maach', 'mangsho',

  // Tamil / Tanglish
  'paal', 'urulaikizhangu', 'vengayam', 'thakkali', 'thayir', 'arisi', 'uppu',
  'inji', 'poondu', 'elumichai', 'kothamalli', 'keerai', 'vazhai', 'maanga',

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
