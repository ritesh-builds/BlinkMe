'use client';

import React, { useState, useEffect, useMemo, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Header } from './Header';
import { CategoryPills } from './CategoryPills';
import { ProductCard } from './ProductCard';
import { useLocation } from '../context/LocationContext';
import { searchProducts, getCatalogProducts, getPopularKeywords } from '../lib/api';
import { matchesCategoryFilter } from '../lib/categories';
import { Product, SearchResponse } from '../lib/types';
import { SparklesIcon, ClockIcon } from './Icons';

const RECENT_KEY = 'blinkme_recent_searches';
const RECENT_EVENT = 'blinkme_recent_updated';

function subscribeRecent(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener(RECENT_EVENT, cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener(RECENT_EVENT, cb);
  };
}

function getRecentSnapshot(): string {
  try {
    return window.localStorage.getItem(RECENT_KEY) || '[]';
  } catch {
    return '[]';
  }
}

function getRecentServerSnapshot(): string {
  return '[]';
}

function saveRecentSearch(term: string) {
  const clean = term.trim();
  if (clean.length < 2) return;
  try {
    const existing: string[] = JSON.parse(window.localStorage.getItem(RECENT_KEY) || '[]');
    const next = [clean, ...existing.filter(item => item.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(RECENT_EVENT));
  } catch {
    // ignore storage errors
  }
}

interface StorefrontViewProps {
  initialQuery?: string;
}

export function StorefrontView({ initialQuery = '' }: StorefrontViewProps) {
  const { currentStore, currentPincode, setIsLocationModalOpen } = useLocation();

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<'relevance' | 'price_asc' | 'price_desc'>('relevance');
  const [page, setPage] = useState(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchMeta, setSearchMeta] = useState<SearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [popularKeywords, setPopularKeywords] = useState<string[]>([
    'doodh', 'aaloo', 'बटाटा', 'kanda', 'amul doodh 60 se kam', 'mujhe chai peeni hai'
  ]);
  const [ignoredFilters, setIgnoredFilters] = useState<string[]>([]);
  const [reloadNonce, setReloadNonce] = useState(0);

  const rawRecent = useSyncExternalStore(subscribeRecent, getRecentSnapshot, getRecentServerSnapshot);
  const recentSearches: string[] = useMemo(() => {
    try {
      const parsed = JSON.parse(rawRecent);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [rawRecent]);

  // Load popular keywords per dark store
  useEffect(() => {
    let active = true;
    getPopularKeywords(currentStore.storeId).then(data => {
      if (active && data?.popularKeywords?.length) {
        setPopularKeywords(data.popularKeywords);
      }
    });
    return () => {
      active = false;
    };
  }, [currentStore.storeId]);

  const handleSearchChange = (nextQuery: string) => {
    setSearchQuery(nextQuery);
    setPage(1);
  };

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    setPage(1);
  };

  // Debounced search / catalog fetch with AbortController
  useEffect(() => {
    const controller = new AbortController();
    const trimmed = searchQuery.trim();

    const timer = setTimeout(async () => {
      setIsLoading(true);
      setErrorMessage(null);

      try {
        if (trimmed.length > 0) {
          const res = await searchProducts(
            {
              q: trimmed,
              storeId: currentStore.storeId,
              pincode: currentPincode,
              page,
              ignore: ignoredFilters.join(',')
            },
            controller.signal
          );
          if (controller.signal.aborted) return;
          setSearchMeta(res);
          setProducts(res.hits.map(h => h.document));
          saveRecentSearch(trimmed);
        } else {
          const data = await getCatalogProducts(page, 24, controller.signal);
          if (controller.signal.aborted) return;
          setSearchMeta(null);
          setProducts(data.items || []);
        }
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        setProducts([]);
        setSearchMeta(null);
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Unable to reach BlinkMe search server. Make sure the backend is running.'
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, currentStore.storeId, currentPincode, page, ignoredFilters, reloadNonce]);

  const visibleProducts = useMemo(() => {
    const filtered = searchQuery.trim()
      ? products
      : products.filter(p => matchesCategoryFilter(p.category, p.aisle, selectedCategory));

    if (sortBy === 'price_asc') {
      return [...filtered].sort((a, b) => Number(a.price) - Number(b.price));
    }
    if (sortBy === 'price_desc') {
      return [...filtered].sort((a, b) => Number(b.price) - Number(a.price));
    }
    return filtered;
  }, [products, searchQuery, selectedCategory, sortBy]);

  const toggleIgnoreFilter = (filterType: string) => {
    setPage(1);
    setIgnoredFilters(prev =>
      prev.includes(filterType) ? prev.filter(f => f !== filterType) : [...prev, filterType]
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header
        initialSearchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        recentSearches={recentSearches}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 w-full flex-1 space-y-5">
        {/* Compact Dark Store Strip (keeps products above the fold) */}
        <section
          aria-label="Active dark store and quick multilingual examples"
          className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-xl text-xs font-extrabold">
              <ClockIcon className="w-3.5 h-3.5 text-emerald-700" />
              <span>Est. 10 mins</span>
            </span>
            <p className="text-xs sm:text-sm font-semibold text-slate-700">
              Shopping from <span className="font-extrabold text-slate-900">{currentStore.name}</span> ({currentPincode})
            </p>
            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 underline cursor-pointer"
            >
              Change
            </button>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[11px] font-bold text-slate-400 shrink-0">Try:</span>
            {['doodh', 'aaloo', 'बटाटा', 'kanda', 'प्याज', 'chai'].map(term => (
              <button
                key={term}
                type="button"
                onClick={() => handleSearchChange(term)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 text-xs font-semibold transition shrink-0 cursor-pointer"
              >
                {term}
              </button>
            ))}
          </div>
        </section>

        {/* Category Navigation & Sort Controls */}
        <section aria-label="Categories and sorting" className="space-y-3">
          {!searchQuery.trim() && (
            <CategoryPills
              selectedCategory={selectedCategory}
              onSelectCategory={handleCategoryChange}
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs sm:text-sm font-bold text-slate-700">
              {searchMeta ? (
                <span>
                  Showing <span className="text-slate-900 font-black">{visibleProducts.length}</span> of{' '}
                  <span className="text-slate-900 font-black">{searchMeta.hitsCount}</span> matches for &ldquo;{searchMeta.query}&rdquo;
                </span>
              ) : (
                <span>
                  {selectedCategory === 'all' ? 'Store Catalog' : 'Filtered Category'} ·{' '}
                  <span className="text-slate-900 font-black">{visibleProducts.length}</span> products
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-xs font-bold text-slate-500">
                Sort:
              </label>
              <select
                id="sort-select"
                value={sortBy}
                onChange={e => setSortBy(e.target.value as 'relevance' | 'price_asc' | 'price_desc')}
                className="text-xs font-bold text-slate-800 bg-white border border-slate-200 rounded-xl px-3 py-1.5 focus:outline-hidden focus:border-emerald-600 cursor-pointer"
              >
                <option value="relevance">Relevance</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </section>

        {/* Conversational Intent & Parsed Smart Filters */}
        {searchMeta && (searchMeta.intent || searchMeta.parsedFilters?.brand || searchMeta.parsedFilters?.maxPrice || searchMeta.parsedFilters?.size) && (
          <section
            aria-label="Detected search intent and filters"
            className="bg-white p-3.5 rounded-2xl border border-slate-200/80 flex flex-wrap items-center justify-between gap-3"
          >
            {searchMeta.intent && (
              <div className="flex items-center gap-1.5 text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 px-3 py-1 rounded-xl">
                <SparklesIcon className="w-3.5 h-3.5 text-amber-600" />
                <span>Intent bundle: {searchMeta.intent.replace(/_/g, ' ')}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Parsed Filters:
              </span>
              {searchMeta.parsedFilters?.brand && (
                <button
                  type="button"
                  onClick={() => toggleIgnoreFilter('brand')}
                  className={`text-xs font-bold px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                    ignoredFilters.includes('brand')
                      ? 'line-through bg-slate-100 text-slate-400 border-slate-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  Brand: {searchMeta.parsedFilters.brand} ×
                </button>
              )}
              {searchMeta.parsedFilters?.maxPrice && (
                <button
                  type="button"
                  onClick={() => toggleIgnoreFilter('price')}
                  className={`text-xs font-bold px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                    ignoredFilters.includes('price')
                      ? 'line-through bg-slate-100 text-slate-400 border-slate-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  Under ₹{searchMeta.parsedFilters.maxPrice} ×
                </button>
              )}
              {searchMeta.parsedFilters?.size && (
                <button
                  type="button"
                  onClick={() => toggleIgnoreFilter('size')}
                  className={`text-xs font-bold px-2.5 py-1 rounded-lg border transition cursor-pointer ${
                    ignoredFilters.includes('size')
                      ? 'line-through bg-slate-100 text-slate-400 border-slate-200'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}
                >
                  Size: {searchMeta.parsedFilters.size} ×
                </button>
              )}
            </div>
          </section>
        )}

        {/* Error Banner */}
        {errorMessage && (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div>
              <h2 className="text-sm font-extrabold text-rose-900">Could not load groceries</h2>
              <p className="text-xs text-rose-700 mt-0.5">{errorMessage}</p>
            </div>
            <button
              type="button"
              onClick={() => setReloadNonce(n => n + 1)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition self-start sm:self-auto cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Product Grid / Loading Skeletons / Empty State */}
        {isLoading ? (
          <div
            aria-label="Loading products"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4"
          >
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-3 border border-slate-200/70 space-y-3">
                <div className="aspect-square blink-shimmer rounded-xl" />
                <div className="h-3 blink-shimmer rounded w-2/3" />
                <div className="h-4 blink-shimmer rounded w-full" />
                <div className="h-7 blink-shimmer rounded-xl w-1/2" />
              </div>
            ))}
          </div>
        ) : !errorMessage && visibleProducts.length > 0 ? (
          <>
            <div
              key={`${searchQuery}-${selectedCategory}-${sortBy}-${page}`}
              className="blink-fade-up grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4"
            >
              {visibleProducts.map((product, idx) => (
                <ProductCard
                  key={product.id || product.productId || `item-${idx}`}
                  product={product}
                />
              ))}
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                ← Previous
              </button>
              <span className="text-xs font-bold text-slate-600">Page {page}</span>
              <button
                type="button"
                disabled={products.length < 20}
                onClick={() => setPage(p => p + 1)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                Next →
              </button>
            </div>
          </>
        ) : !errorMessage ? (
          <div className="bg-white rounded-3xl p-8 sm:p-10 text-center border border-slate-200/80 space-y-4 max-w-lg mx-auto">
            <h2 className="text-base font-black text-slate-900">
              {searchQuery.trim()
                ? `No products found for "${searchQuery}"`
                : 'No products in this category yet'}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {searchQuery.trim()
                ? `No matching items in ${currentStore.name}. Try another keyword or switch category:`
                : 'Try selecting All Products or searching for a grocery item.'}
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {searchQuery.trim() ? (
                popularKeywords.map(kw => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => handleSearchChange(kw)}
                    className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 text-xs font-bold transition border border-slate-200 cursor-pointer"
                  >
                    {kw}
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  onClick={() => handleCategoryChange('all')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer"
                >
                  Show All Products
                </button>
              )}
            </div>
          </div>
        ) : null}
      </main>

      <footer className="mt-auto border-t border-slate-200 bg-white py-5 text-xs text-slate-500 font-medium">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-black text-amber-500 text-sm">Blink<span className="text-emerald-700">Me</span></span>
            <span>· Hyperlocal Pan-Indic Grocery Search</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Typesense Hybrid Search · Kafka Ingestion</span>
            <Link href="/admin" className="font-bold text-emerald-700 hover:underline">
              Seller Admin
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
