import {
  SearchResponse,
  DarkStore,
  DashboardOverview,
  TagCandidate,
  Product,
  PreviewTagsResponse
} from './types';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5004';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.error === 'string') return data.error;
    if (typeof data?.message === 'string') return data.message;
    if (typeof data?.reason === 'string') return data.reason;
  } catch {
    // ignore JSON parse failure
  }
  if (res.status === 429) return 'Too many requests. Please wait a moment and try again.';
  return `${fallback} (HTTP ${res.status})`;
}

export async function searchProducts(
  params: {
    q: string;
    storeId?: string;
    pincode?: string;
    page?: number;
    ignore?: string;
  },
  signal?: AbortSignal
): Promise<SearchResponse> {
  const query = new URLSearchParams();
  if (params.q) query.set('q', params.q);
  if (params.storeId) query.set('storeId', params.storeId);
  if (params.pincode) query.set('pincode', params.pincode);
  if (params.page) query.set('page', String(params.page));
  if (params.ignore) query.set('ignore', params.ignore);

  const res = await fetch(`${API_BASE_URL}/search?${query.toString()}`, {
    cache: 'no-store',
    signal
  });
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res, 'Search request failed'), res.status);
  }
  return res.json();
}

export async function getSearchSuggestions(
  q: string,
  storeId?: string,
  signal?: AbortSignal
): Promise<string[]> {
  if (!q || q.trim().length < 2) return [];
  const query = new URLSearchParams({ q });
  if (storeId) query.set('storeId', storeId);

  try {
    const res = await fetch(`${API_BASE_URL}/search/suggest?${query.toString()}`, { signal });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.suggestions) ? data.suggestions : [];
  } catch {
    return [];
  }
}

export async function getPopularKeywords(storeId?: string): Promise<{
  trendingCategories: { name: string; icon: string }[];
  popularKeywords: string[];
}> {
  try {
    const query = storeId ? `?storeId=${encodeURIComponent(storeId)}` : '';
    const res = await fetch(`${API_BASE_URL}/search/popular${query}`);
    if (!res.ok) throw new Error('Failed to load popular keywords');
    return res.json();
  } catch {
    return {
      trendingCategories: [],
      popularKeywords: ['doodh', 'aaloo', 'amul butter', 'onion', 'bread', 'maggi', 'curd']
    };
  }
}

export async function getDarkStores(): Promise<DarkStore[]> {
  const res = await fetch(`${API_BASE_URL}/locations/stores`);
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res, 'Failed to load dark stores'), res.status);
  }
  const data = await res.json();
  return data.stores || [];
}

export async function getCities(): Promise<string[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/locations/cities`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.cities) ? data.cities : [];
  } catch {
    return [];
  }
}

export async function resolveStoreByPincode(pincode: string): Promise<DarkStore | null> {
  const res = await fetch(`${API_BASE_URL}/locations/resolve?pincode=${encodeURIComponent(pincode)}`);
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res, 'Failed to resolve pincode'), res.status);
  }
  const data = await res.json();
  return data.store || null;
}

export async function getCatalogProducts(
  page: number = 1,
  limit: number = 24,
  signal?: AbortSignal
): Promise<{ page: number; items: Product[] }> {
  const res = await fetch(`${API_BASE_URL}/products?page=${page}&limit=${limit}`, {
    cache: 'no-store',
    signal
  });
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res, 'Failed to load catalog products'), res.status);
  }
  return res.json();
}

export async function getProductCategories(): Promise<string[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/products/categories`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.aisles) ? data.aisles : [];
  } catch {
    return [];
  }
}

export async function sendAnalyticsEvent(event: {
  type: 'click' | 'add_to_cart';
  query?: string;
  productId?: string;
  storeId?: string;
  city?: string;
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
    // Non-blocking telemetry
  }
}

export async function previewProductTags(
  payload: {
    title: string;
    category: string;
    brand?: string;
    pack_size?: string;
    mode?: 'rules' | 'full';
  },
  signal?: AbortSignal
): Promise<PreviewTagsResponse> {
  const res = await fetch(`${API_BASE_URL}/products/preview-tags`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal
  });
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res, 'Failed to preview tags'), res.status);
  }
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
}): Promise<{ status: string; productId: string; eventId?: string; message: string }> {
  const res = await fetch(`${API_BASE_URL}/products`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res, 'Product ingestion failed'), res.status);
  }
  return res.json();
}

export async function getDashboardOverview(city?: string): Promise<DashboardOverview> {
  const query = city && city !== 'All' ? `?city=${encodeURIComponent(city)}` : '';
  const res = await fetch(`${API_BASE_URL}/analytics/overview${query}`, {
    cache: 'no-store'
  });
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res, 'Failed to fetch dashboard overview'), res.status);
  }
  return res.json();
}

export async function getPendingSuggestions(): Promise<TagCandidate[]> {
  const res = await fetch(`${API_BASE_URL}/analytics/suggestions`, {
    cache: 'no-store'
  });
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res, 'Failed to fetch tag suggestions'), res.status);
  }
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
  if (!res.ok) {
    throw new ApiError(await parseErrorMessage(res, 'Failed to reject tag suggestion'), res.status);
  }
  return res.json();
}
