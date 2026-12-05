export interface Product {
  id?: string;
  productId?: string;
  title: string;
  brand?: string;
  category: string;
  aisle?: string;
  pack_size?: string;
  price: number;
  originalPrice?: number;
  tags?: string[];
  admin_tags?: string[];
  flat_search_tokens?: string[];
  available_store_ids?: string[];
  in_stock?: boolean;
  status?: 'pending' | 'enriched' | 'indexed';
  image?: string;
  createdAt?: string;
  updatedAt?: string;
  indexedAt?: string;
}

export interface DarkStore {
  storeId: string;
  name: string;
  city: string;
  state?: string;
  pincodes: string[];
  address?: string;
}

export interface SearchResponse {
  query: string;
  cleanQuery: string;
  intent?: string;
  parsedFilters?: {
    brand?: string;
    size?: string;
    maxPrice?: number;
  };
  store: {
    id: string;
    name: string;
    city: string;
  };
  page: number;
  hitsCount: number;
  hits: {
    document: Product;
    score?: number;
  }[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface DashboardOverview {
  totalSearchesToday: number;
  uniqueVisitorsToday: number;
  zeroResultsRatePct: number;
  clickThroughRatePct: number;
  scriptSplit: {
    english: number;
    devanagari: number;
    tamil: number;
    bengali: number;
    other: number;
  };
  topSearches: { query: string; count: number }[];
  zeroResultSearches: { query: string; count: number }[];
  liveSearches: { query: string; storeId?: string; hitsCount?: number; time: string }[];
}

export interface TagCandidate {
  id: string;
  query: string;
  productId: string;
  productTitle: string;
  category: string;
  clicksCount: number;
  distinctShoppers: number;
  status: 'pending' | 'approved' | 'rejected';
}

export interface PreviewTagsResponse {
  mode: 'rules' | 'full';
  tags?: string[];
  ruleTags?: string[];
  aiTags?: string[];
  allVerifiedTags?: string[];
}
