export interface SearchEvent {
  eventId: string;
  type: 'search';
  query: string;
  cleanQuery: string;
  pincode?: string;
  storeId?: string;
  city?: string;
  hitsCount: number;
  matchedBy: 'keyword' | 'vector' | 'hybrid' | 'zero';
  timestamp: string;
  shopperId: string;
}

export interface ProductClickEvent {
  eventId: string;
  type: 'click' | 'add_to_cart';
  productId: string;
  query?: string;
  storeId?: string;
  timestamp: string;
  shopperId: string;
}

export type AnalyticsEvent = SearchEvent | ProductClickEvent;

