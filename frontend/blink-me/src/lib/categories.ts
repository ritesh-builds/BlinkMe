export interface CategoryDef {
  id: string;
  name: string;
  tagline: string;
  matchTerms: string[];
}

export const QUICK_COMMERCE_CATEGORIES: CategoryDef[] = [
  {
    id: 'all',
    name: 'All Products',
    tagline: 'Full Catalog',
    matchTerms: []
  },
  {
    id: 'vegetables_fruits',
    name: 'Fruits & Vegetables',
    tagline: 'Farm Fresh',
    matchTerms: ['vegetable', 'fruit', 'produce']
  },
  {
    id: 'dairy_breakfast',
    name: 'Dairy & Eggs',
    tagline: 'Milk, Curd, Paneer',
    matchTerms: ['dairy', 'breakfast', 'milk', 'egg']
  },
  {
    id: 'atta_rice_dal',
    name: 'Atta, Rice & Dal',
    tagline: 'Kitchen Staples',
    matchTerms: ['atta', 'rice', 'dal', 'staple', 'oil', 'masala']
  },
  {
    id: 'munchies_snacks',
    name: 'Snacks',
    tagline: 'Chips & Namkeen',
    matchTerms: ['munch', 'snack', 'chips', 'namkeen']
  },
  {
    id: 'cold_drinks',
    name: 'Beverages',
    tagline: 'Juices & Soda',
    matchTerms: ['drink', 'juice', 'beverage', 'soda', 'tea', 'coffee']
  },
  {
    id: 'instant_frozen',
    name: 'Packaged Foods',
    tagline: 'Noodles & Ready Meals',
    matchTerms: ['instant', 'frozen', 'packaged', 'noodle', 'sauce']
  },
  {
    id: 'bakery_biscuits',
    name: 'Bakery & Biscuits',
    tagline: 'Breads & Cookies',
    matchTerms: ['bakery', 'biscuit', 'bread', 'cake']
  },
  {
    id: 'tea_coffee',
    name: 'Tea & Coffee',
    tagline: 'Chai Patti & Beans',
    matchTerms: ['tea', 'coffee', 'chai']
  },
  {
    id: 'cleaning_household',
    name: 'Household Essentials',
    tagline: 'Cleaning & Care',
    matchTerms: ['clean', 'household', 'personal', 'care', 'home']
  }
];

export function matchesCategoryFilter(productCategory: string | undefined, productAisle: string | undefined, categoryId: string): boolean {
  if (categoryId === 'all') return true;
  const def = QUICK_COMMERCE_CATEGORIES.find(c => c.id === categoryId);
  if (!def) return true;

  const haystack = `${productCategory || ''} ${productAisle || ''}`.toLowerCase();
  return def.matchTerms.some(term => haystack.includes(term));
}
