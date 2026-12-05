import { QuickCommerceAisle } from './categories.js';

export interface IndicTagsStructure {
  regional_native: Record<string, string[]>;
  romanized: string[];
  common_typos: string[];
  flat_search_tokens: string[];
}

export interface StoreInventoryStatus {
  stock: number;
  is_available: boolean;
}

export interface ProductItem {
  id: string;
  title: string;
  pack_size: string;
  brand: string;
  category: QuickCommerceAisle | string;
  price: number;
  tags: IndicTagsStructure;
  flat_search_tokens: string[];
  embedding: number[];
  inventory: Record<string, StoreInventoryStatus>; // storeId -> status
  available_store_ids: string[];
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ProductIngestEvent {
  eventId: string;
  productId: string;
  title: string;
  pack_size?: string;
  brand?: string;
  category: string;
  price: number;
  tags?: string[];
  assigned_store_ids?: string[];
  timestamp: string;
}

