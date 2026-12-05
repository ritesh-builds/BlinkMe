/**
 * Jaldi V2 Intent Mapping
 * Maps natural conversational lifestyle intents to grocery bundles
 */

export interface IntentBundle {
  intent: string;
  triggerPhrases: string[];
  expandedKeywords: string[];
  categories: string[];
}

export const COMMON_INTENTS: IntentBundle[] = [
  {
    intent: 'make_chai',
    triggerPhrases: [
      'chai peeni hai', 'make tea', 'chai banana hai', 'morning tea',
      'tea time', 'kadak chai', 'garam chai', 'tea snacks'
    ],
    expandedKeywords: ['tea', 'chai patti', 'milk', 'doodh', 'sugar', 'cheeni', 'ginger', 'adrak', 'elaichi', 'biscuit', 'rusk'],
    categories: ['Tea, Coffee & More', 'Dairy & Breakfast', 'Bakery & Biscuits']
  },
  {
    intent: 'make_maggi',
    triggerPhrases: ['maggi khani hai', 'instant snack', 'late night hunger', 'quick noodles'],
    expandedKeywords: ['maggi', 'instant noodles', 'cheese', 'butter', 'ketchup', 'chips'],
    categories: ['Instant & Frozen', 'Dairy & Breakfast', 'Munchies & Snacks']
  },
  {
    intent: 'make_dal_chawal',
    triggerPhrases: ['dal chawal khana hai', 'lunch ingredients', 'dinner staples'],
    expandedKeywords: ['toor dal', 'moong dal', 'basmati rice', 'ghee', 'jeera', 'haldi', 'aachar'],
    categories: ['Atta, Rice & Dal', 'Dairy & Breakfast']
  },
  {
    intent: 'breakfast_essentials',
    triggerPhrases: ['nashta karna hai', 'breakfast items', 'quick breakfast'],
    expandedKeywords: ['bread', 'butter', 'eggs', 'milk', 'jam', 'oats', 'cornflakes'],
    categories: ['Dairy & Breakfast', 'Bakery & Biscuits']
  }
];

export function detectIntent(query: string): IntentBundle | null {
  const normalized = query.toLowerCase().trim();
  for (const bundle of COMMON_INTENTS) {
    for (const phrase of bundle.triggerPhrases) {
      if (normalized.includes(phrase)) {
        return bundle;
      }
    }
  }
  return null;
}

