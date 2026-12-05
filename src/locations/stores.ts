export interface DarkStoreInfo {
  storeId: string;
  name: string;
  city: string;
  state: string;
  pincodes: string[];
}

export const CITIES = ['Delhi NCR', 'Bengaluru', 'Mumbai', 'Hyderabad', 'Pune'];

export const STORES: DarkStoreInfo[] = [
  {
    storeId: 'store_delhi_south_01',
    name: 'Hauz Khas Dark Store',
    city: 'Delhi NCR',
    state: 'Delhi',
    pincodes: ['110016', '110017', '110049', '110029']
  },
  {
    storeId: 'store_delhi_east_02',
    name: 'Preet Vihar Dark Store',
    city: 'Delhi NCR',
    state: 'Delhi',
    pincodes: ['110092', '110091']
  },
  {
    storeId: 'store_blr_koramangala_04',
    name: 'Koramangala Dark Store',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincodes: ['560034', '560095', '560102', '560047']
  },
  {
    storeId: 'store_blr_indiranagar_01',
    name: 'Indiranagar Dark Store',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincodes: ['560038', '560008']
  },
  {
    storeId: 'store_mum_andheri_02',
    name: 'Andheri West Dark Store',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincodes: ['400053', '400058', '400061']
  }
];

export function resolveStoreByPincode(pincode: string): DarkStoreInfo | null {
  const p = pincode.trim();
  for (const s of STORES) {
    if (s.pincodes.includes(p)) return s;
  }
  return null;
}

export function searchStores(query: string): DarkStoreInfo[] {
  const q = query.toLowerCase().trim();
  return STORES.filter(s =>
    s.name.toLowerCase().includes(q) ||
    s.city.toLowerCase().includes(q) ||
    s.pincodes.some(p => p.includes(q))
  );
}

