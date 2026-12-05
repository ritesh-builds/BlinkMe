import { SearchResponse, DarkStore, DashboardOverview, TagCandidate, Product } from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004';

export async function searchProducts(params: {
  q: string;
  storeId?: string;
  pincode?: string;
  page?: number;
  ignore?: string;
}): Promise<SearchResponse> {
  const query = new URLSearchParams();
  if (params.q) query.set('q', params.q);
  if (params.storeId) query.set('storeId', params.storeId);
  if (params.pincode) query.set('pincode', params.pincode);
  if (params.page) query.set('page', String(params.page));
  if (params.ignore) query.set('ignore', params.ignore);

  const res = await fetch(`${API_BASE_URL}/search?${query.toString()}`, {
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`Search failed: ${res.statusText}`);
  return res.json();
}

export async function getSearchSuggestions(q: string, storeId?: string): Promise<string[]> {
  if (!q || q.trim().length < 2) return [];
  const query = new URLSearchParams({ q });
  if (storeId) query.set('storeId', storeId);

  try {
    const res = await fetch(`${API_BASE_URL}/search/suggest?${query.toString()}`);
    if (!res.ok) return [];
    const data = await res.json();
    return data.suggestions || [];
  } catch {
    return [];
  }
}

export async function getPopularKeywords(storeId?: string): Promise<{
  trendingCategories: { name: string; icon: string }[];
  popularKeywords: string[];
}> {
  try {
    const query = storeId ? `?storeId=${storeId}` : '';
    const res = await fetch(`${API_BASE_URL}/search/popular${query}`);
    if (!res.ok) throw new Error();
    return res.json();
  } catch {
    return {
      trendingCategories: [
        { name: 'Dairy & Breakfast', icon: '🥛' },
        { name: 'Vegetables & Fruits', icon: '🥔' },
        { name: 'Munchies & Snacks', icon: '🍿' },
        { name: 'Cold Drinks & Juices', icon: '🥤' },
        { name: 'Instant & Frozen', icon: '🍜' }
      ],
      popularKeywords: ['doodh', 'aaloo', 'amul butter', 'onion', 'bread', 'maggi', 'curd']
    };
  }
}

export async function getDarkStores(): Promise<DarkStore[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/locations/stores`);
    if (!res.ok) throw new Error();
    const data = await res.json();
    return data.stores || [];
  } catch {
    return [
      {
        storeId: 'store_delhi_south_01',
        name: 'Hauz Khas Dark Store',
        city: 'Delhi NCR',
        pincodes: ['110016', '110017', '110049'],
        address: 'Plot 4, Aurobindo Marg, Hauz Khas'
      },
      {
        storeId: 'store_blr_koramangala_04',
        name: 'Koramangala 4th Block Store',
        city: 'Bengaluru',
        pincodes: ['560034', '560095'],
        address: '80 Feet Road, 4th Block, Koramangala'
      },
      {
        storeId: 'store_mum_andheri_02',
        name: 'Andheri West Dark Store',
        city: 'Mumbai',
        pincodes: ['400053', '400058'],
        address: 'Veera Desai Industrial Estate, Andheri West'
      }
    ];
  }
}

export async function resolveStoreByPincode(pincode: string): Promise<DarkStore | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/locations/resolve?pincode=${encodeURIComponent(pincode)}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.store || null;
  } catch {
    return null;
  }
}

export async function getCatalogProducts(page: number = 1, limit: number = 24): Promise<{ page: number; items: Product[] }> {
  try {
    const res = await fetch(`${API_BASE_URL}/products?page=${page}&limit=${limit}`, {
      cache: 'no-store'
    });
    if (!res.ok) return { page, items: [] };
    return res.json();
  } catch {
    return { page, items: [] };
  }
}

export async function sendAnalyticsEvent(event: {
  type: 'search' | 'click' | 'add_to_cart';
  query?: string;
  productId?: string;
  shopperId?: string;
}): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...event,
        timestamp: new Date().toISOString()
      })
    });
  } catch {
    // Analytics failures must not break client UI
  }
}

export async function previewProductTags(payload: {
  title: string;
  category: string;
  brand?: string;
  pack_size?: string;
  mode?: 'rules' | 'full';
}): Promise<{ ruleTags: string[]; aiTags?: string[]; allVerifiedTags?: string[] }> {
  const res = await fetch(`${API_BASE_URL}/products/preview-tags`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Failed to preview tags');
  return res.json();
}

export async function createProduct(payload: {
  productId?: string;
  title: string;
  brand: string;
  category: string;
  pack_size: string;
  price: number;
  tags: string[];
  assigned_store_ids?: string[];
}): Promise<{ status: string; productId: string; message: string }> {
  const res = await fetch(`${API_BASE_URL}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Product creation failed');
  return res.json();
}

export async function getDashboardOverview(city?: string): Promise<DashboardOverview> {
  const query = city && city !== 'All' ? `?city=${encodeURIComponent(city)}` : '';
  const res = await fetch(`${API_BASE_URL}/analytics/overview${query}`, {
    cache: 'no-store'
  });
  if (!res.ok) throw new Error('Failed to fetch dashboard overview');
  return res.json();
}

export async function getPendingSuggestions(): Promise<TagCandidate[]> {
  const res = await fetch(`${API_BASE_URL}/analytics/suggestions`, {
    cache: 'no-store'
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.suggestions || [];
}

export async function approveSuggestion(id: string): Promise<{ success: boolean; reason?: string }> {
  const res = await fetch(`${API_BASE_URL}/analytics/suggestions/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  return res.json();
}

export async function rejectSuggestion(id: string): Promise<{ success: boolean }> {
  const res = await fetch(`${API_BASE_URL}/analytics/suggestions/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  return res.json();
}

