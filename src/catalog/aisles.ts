export const QUICK_COMMERCE_AISLES = [
  'Dairy & Breakfast',
  'Vegetables & Fruits',
  'Munchies & Snacks',
  'Cold Drinks & Juices',
  'Instant & Frozen',
  'Tea, Coffee & More',
  'Bakery & Biscuits',
  'Atta, Rice & Dal',
  'Cleaning & Household'
] as const;

export type QuickCommerceAisle = typeof QUICK_COMMERCE_AISLES[number];

