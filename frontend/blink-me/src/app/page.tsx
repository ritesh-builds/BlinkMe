'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Header } from '../components/Header';
import { CategoryPills } from '../components/CategoryPills';
import { ProductCard } from '../components/ProductCard';
import { useLocation } from '../context/LocationContext';
import { searchProducts, getCatalogProducts, getPopularKeywords, sendAnalyticsEvent } from '../lib/api';
import { Product, SearchResponse } from '../lib/types';
import { SparklesIcon, ClockIcon } from '../components/Icons';

export default function StorefrontPage() {
  const { currentStore, currentPincode } = useLocation();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [products, setProducts] = useState<Product[]>([]);
  const [searchMeta, setSearchMeta] = useState<SearchResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [popularKeywords, setPopularKeywords] = useState<string[]>([]);
  const [ignoredFilters, setIgnoredFilters] = useState<string[]>([]);

  // Load initial popular keywords
  useEffect(() => {
    getPopularKeywords(currentStore.storeId).then(data => {
      if (data && data.popularKeywords) {
        setPopularKeywords(data.popularKeywords);
      }
    });
  }, [currentStore.storeId]);

  // Main product fetch / search handler
  const loadProducts = useCallback(async () => {
    setIsLoading(true);
    try {
      if (searchQuery.trim().length > 0) {
        // Hybrid Indic search
        const res = await searchProducts({
          q: searchQuery.trim(),
          storeId: currentStore.storeId,
          pincode: currentPincode,
          ignore: ignoredFilters.join(',')
        });
        setSearchMeta(res);
        setProducts(res.hits.map(h => h.document));

        sendAnalyticsEvent({
          type: 'search',
          query: searchQuery.trim()
        });
      } else {
        // Default dark store catalog
        setSearchMeta(null);
        const data = await getCatalogProducts(1, 24);
        let items = data.items;

        if (selectedCategory !== 'all') {
          const catKeywords = selectedCategory.replace('_', ' ').toLowerCase();
          items = items.filter(p =>
            p.category.toLowerCase().includes(catKeywords) ||
            (p.aisle && p.aisle.toLowerCase().includes(catKeywords))
          );
        }
        setProducts(items);
      }
    } catch {
      setProducts([]);
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, selectedCategory, currentStore.storeId, currentPincode, ignoredFilters]);

  // Debounced search trigger
  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadProducts]);

  const toggleIgnoreFilter = (filterType: string) => {
    setIgnoredFilters(prev =>
      prev.includes(filterType) ? prev.filter(f => f !== filterType) : [...prev, filterType]
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/60">
      {/* Quick-Commerce Header */}
      <Header
        initialSearchQuery={searchQuery}
        onSearchChange={q => setSearchQuery(q)}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 w-full flex-1 space-y-6">
        {/* Blinkit-Style Top Promotional Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-emerald-800 via-emerald-700 to-teal-800 text-white p-5 sm:p-7 shadow-lg shadow-emerald-900/10">
          <div className="relative z-10 max-w-2xl space-y-2">
            <div className="inline-flex items-center gap-1.5 bg-amber-400 text-slate-950 px-2.5 py-0.5 rounded-full text-[11px] font-black tracking-wider uppercase">
              ⚡ 10-Minute Grocery Delivery
            </div>
            <h1 className="text-xl sm:text-3xl font-black tracking-tight leading-tight">
              India&apos;s Pan-Indic Grocery Discovery
            </h1>
            <p className="text-xs sm:text-sm text-emerald-100 font-medium">
              Search in 12 Indian languages or colloquial Hinglish — &quot;doodh&quot;, &quot;दूध&quot;, &quot;aaloo&quot;, &quot;बटाटा&quot;, &quot;kanda&quot;, or &quot;mujhe chai peeni hai&quot;.
            </p>
            <div className="pt-2 flex items-center gap-4 text-xs font-bold text-emerald-200">
              <span className="flex items-center gap-1">
                <ClockIcon className="w-3.5 h-3.5 text-amber-400" />
                Store: {currentStore.name}
              </span>
              <span>•</span>
              <span>Pincode: {currentPincode}</span>
            </div>
          </div>
        </div>

        {/* Category Pills Navigation (When not searching) */}
        {!searchQuery && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wider">
                Explore Categories
              </h2>
              <span className="text-xs font-semibold text-slate-400">
                Local Dark Store Inventory
              </span>
            </div>
            <CategoryPills
              selectedCategory={selectedCategory}
              onSelectCategory={catId => setSelectedCategory(catId)}
            />
          </div>
        )}

        {/* Conversational Intent & Parsed Filter Bar (When searching) */}
        {searchMeta && (
          <div className="space-y-3 bg-white p-4 rounded-3xl border border-slate-100 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-800">
                  Results for &quot;{searchMeta.query}&quot;
                </span>
                <span className="text-xs font-bold bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full">
                  {searchMeta.hitsCount} {searchMeta.hitsCount === 1 ? 'item' : 'items'} found
                </span>
              </div>

              {searchMeta.intent && (
                <div className="flex items-center gap-1.5 text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200/60 px-3 py-1 rounded-xl">
                  <SparklesIcon className="w-3.5 h-3.5 text-amber-600" />
                  <span>Intent Bundle: {searchMeta.intent.replace('_', ' ').toUpperCase()}</span>
                </div>
              )}
            </div>

            {/* Parsed Filters Toggle Chips */}
            {searchMeta.parsedFilters && (
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-50">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  Applied Smart Filters:
                </span>
                {searchMeta.parsedFilters.brand && (
                  <button
                    onClick={() => toggleIgnoreFilter('brand')}
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border transition ${
                      ignoredFilters.includes('brand')
                        ? 'line-through bg-slate-100 text-slate-400 border-slate-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    Brand: {searchMeta.parsedFilters.brand} ✕
                  </button>
                )}
                {searchMeta.parsedFilters.maxPrice && (
                  <button
                    onClick={() => toggleIgnoreFilter('price')}
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border transition ${
                      ignoredFilters.includes('price')
                        ? 'line-through bg-slate-100 text-slate-400 border-slate-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    Price: ≤ ₹{searchMeta.parsedFilters.maxPrice} ✕
                  </button>
                )}
                {searchMeta.parsedFilters.size && (
                  <button
                    onClick={() => toggleIgnoreFilter('size')}
                    className={`text-xs font-bold px-2.5 py-0.5 rounded-lg border transition ${
                      ignoredFilters.includes('size')
                        ? 'line-through bg-slate-100 text-slate-400 border-slate-200'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}
                  >
                    Size: {searchMeta.parsedFilters.size} ✕
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Product Grid / Empty State */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {[...Array(12)].map((_, i) => (
              <div key={i} className="bg-white rounded-3xl p-3.5 border border-slate-100 animate-pulse space-y-3">
                <div className="aspect-square bg-slate-100 rounded-2xl" />
                <div className="h-3 bg-slate-100 rounded-md w-3/4" />
                <div className="h-4 bg-slate-100 rounded-md w-full" />
                <div className="h-6 bg-slate-100 rounded-xl w-1/2" />
              </div>
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {products.map((product, idx) => (
              <ProductCard
                key={product.id || product.productId || idx}
                product={product}
              />
            ))}
          </div>
        ) : (
          /* Empty Search Results Screen */
          <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-slate-100 space-y-4 max-w-lg mx-auto">
            <span className="text-5xl">🔍</span>
            <h3 className="text-base font-black text-slate-800">
              No products found for &quot;{searchQuery}&quot;
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              We couldn&apos;t find an exact match in {currentStore.name}. Try one of our top trending searches below:
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              {popularKeywords.map((kw, i) => (
                <button
                  key={i}
                  onClick={() => setSearchQuery(kw)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-slate-700 text-xs font-bold transition border border-slate-200"
                >
                  {kw}
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500 font-medium">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-amber-500 text-sm">BlinkMe</span>
            <span>• 10-Minute Hyperlocal Indian Grocery Search</span>
          </div>
          <div className="flex items-center gap-4">
            <span>Powered by Typesense Hybrid Search + Kafka Pipeline</span>
            <a href="/admin" className="font-bold text-emerald-700 hover:underline">Admin Center</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
