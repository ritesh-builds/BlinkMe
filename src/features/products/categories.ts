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

export interface DarkStore {
  storeId: string;
  name: string;
  city: string;
  serviceablePincodes: string[];
}

export const SAMPLE_DARK_STORES: DarkStore[] = [
  {
    storeId: 'store_delhi_south_01',
    name: 'Hauz Khas Dark Store',
    city: 'Delhi NCR',
    serviceablePincodes: ['110016', '110017', '110049', '110029']
  },
  {
    storeId: 'store_blr_koramangala_04',
    name: 'Koramangala Dark Store',
    city: 'Bengaluru',
    serviceablePincodes: ['560034', '560095', '560102', '560047']
  },
  {
    storeId: 'store_mum_andheri_02',
    name: 'Andheri West Dark Store',
    city: 'Mumbai',
    serviceablePincodes: ['400053', '400058', '400061']
  }
];

export function resolveDarkStoreByPincode(pincode: string): DarkStore | null {
  for (const store of SAMPLE_DARK_STORES) {
    if (store.serviceablePincodes.includes(pincode.trim())) {
      return store;
    }
  }
  return null;
}

