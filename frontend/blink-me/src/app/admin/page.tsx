'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { TagPillGroup, EditableTag } from '../../components/TagPillGroup';
import {
  getDashboardOverview,
  getPendingSuggestions,
  approveSuggestion,
  rejectSuggestion,
  createProduct,
  previewProductTags,
  getCatalogProducts,
  getCities
} from '../../lib/api';
import { DashboardOverview, TagCandidate, Product } from '../../lib/types';
import { ShieldCheckIcon, CheckIcon, CloseIcon, SearchIcon } from '../../components/Icons';

const ADMIN_CATEGORIES = [
  'Dairy & Breakfast',
  'Vegetables & Fruits',
  'Munchies & Snacks',
  'Cold Drinks & Juices',
  'Instant & Frozen',
  'Tea, Coffee & More',
  'Bakery & Biscuits',
  'Atta, Rice & Dal',
  'Cleaning & Household'
];

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'catalog' | 'tag_safety'>('overview');

  // Overview analytics state
  const [selectedCity, setSelectedCity] = useState('All');
  const [cities, setCities] = useState<string[]>(['Delhi NCR', 'Bengaluru', 'Mumbai', 'Gurugram', 'Faridabad', 'Panipat', 'Rohtak', 'Hisar', 'Karnal']);
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  // Catalog state
  const [catalogItems, setCatalogItems] = useState<Product[]>([]);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Suggestions queue state
  const [suggestions, setSuggestions] = useState<TagCandidate[]>([]);
  const [queueNotice, setQueueNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Add Product form state
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('Amul');
  const [category, setCategory] = useState('Dairy & Breakfast');
  const [packSize, setPackSize] = useState('500 ml');
  const [price, setPrice] = useState('');
  const [tags, setTags] = useState<EditableTag[]>([]);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [formNotice, setFormNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load overview metrics whenever city filter changes
  useEffect(() => {
    let active = true;
    getDashboardOverview(selectedCity)
      .then(data => {
        if (!active) return;
        setOverview(data);
        setStatsError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setOverview(null);
        setStatsError(err instanceof Error ? err.message : 'Unable to load analytics overview.');
      })
      .finally(() => {
        if (active) setIsLoadingStats(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCity]);

  // Load pending AI tag suggestions & initial catalog products
  useEffect(() => {
    let active = true;
    getPendingSuggestions()
      .then(list => {
        if (active) setSuggestions(list);
      })
      .catch(() => {
        // handled cleanly with empty queue state
      });

    getCities().then(list => {
      if (active && list.length > 0) setCities(list);
    });

    getCatalogProducts(1, 50)
      .then(data => {
        if (!active) return;
        setCatalogItems(data.items || []);
        setCatalogError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setCatalogError(err instanceof Error ? err.message : 'Unable to load product catalog.');
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Debounced instant rule-tag preview while seller types product title
  useEffect(() => {
    const trimmed = title.trim();
    if (trimmed.length < 3) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await previewProductTags(
          { title: trimmed, brand, category, pack_size: packSize, mode: 'rules' },
          controller.signal
        );
        if (controller.signal.aborted) return;
        const ruleList = res.tags || res.ruleTags || [];
        setTags(prev => {
          const nonRules = prev.filter(t => t.source !== 'rule');
          const nextRules: EditableTag[] = ruleList
            .filter(val => !nonRules.some(existing => existing.value === val))
            .map(val => ({ value: val, source: 'rule' }));
          return [...nextRules, ...nonRules];
        });
      } catch {
        // non-blocking instant rule preview
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [title, brand, category, packSize]);

  // Explicit AI tag generation via Ollama Gemma 3 + Tag Safety Gate
  const handleGenerateAI = async () => {
    if (!title.trim()) {
      setFormNotice({ type: 'error', text: 'Enter a product title before generating AI tags.' });
      return;
    }
    setIsLoadingAI(true);
    setAiError(null);
    setFormNotice(null);

    try {
      const res = await previewProductTags({
        title: title.trim(),
        brand,
        category,
        pack_size: packSize,
        mode: 'full'
      });

      const verified = res.allVerifiedTags || [];
      const ruleSet = new Set(res.ruleTags || []);
      setTags(prev => {
        const merged = [...prev];
        for (const tag of verified) {
          if (!merged.some(m => m.value === tag)) {
            merged.push({
              value: tag,
              source: ruleSet.has(tag) ? 'rule' : 'ai'
            });
          }
        }
        return merged;
      });
      setFormNotice({
        type: 'success',
        text: `Generated and safety-checked ${verified.length} tags. Review chips below before saving.`
      });
    } catch (err: unknown) {
      setAiError(
        err instanceof Error
          ? `AI suggestion unavailable (${err.message}). Keeping rule-based and manual tags.`
          : 'AI service timed out or offline. Keeping rule-based and manual tags.'
      );
    } finally {
      setIsLoadingAI(false);
    }
  };

  // Submit product to Kafka ingestion queue (HTTP 202)
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    if (!title.trim()) {
      setFormNotice({ type: 'error', text: 'Product title is required.' });
      return;
    }
    if (!price || Number.isNaN(numericPrice) || numericPrice <= 0) {
      setFormNotice({ type: 'error', text: 'Enter a valid price greater than 0.' });
      return;
    }

    setIsSubmitting(true);
    setFormNotice(null);

    try {
      const res = await createProduct({
        title: title.trim(),
        brand: brand.trim() || 'Generic',
        category,
        pack_size: packSize.trim() || 'Standard',
        price: numericPrice,
        tags: tags.map(t => t.value)
      });

      setFormNotice({
        type: 'info',
        text: `Product accepted for processing (${res.productId}). Queued onto Kafka — enrichment and Typesense indexing run asynchronously.`
      });

      // Optimistically reflect queued status in catalog list
      setCatalogItems(prev => [
        {
          productId: res.productId,
          title: title.trim(),
          brand: brand.trim() || 'Generic',
          category,
          pack_size: packSize.trim() || 'Standard',
          price: numericPrice,
          status: 'pending'
        },
        ...prev
      ]);

      setTitle('');
      setPrice('');
      setTags([]);
    } catch (err: unknown) {
      setFormNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to queue product.'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleApprove = async (id: string) => {
    setQueueNotice(null);
    try {
      const res = await approveSuggestion(id);
      if (res.success) {
        setSuggestions(prev => prev.filter(s => s.id !== id));
        setQueueNotice({
          type: 'success',
          text: 'Tag passed the Safety Gate and is now live in MongoDB & Typesense.'
        });
      } else {
        setSuggestions(prev => prev.filter(s => s.id !== id));
        setQueueNotice({
          type: 'error',
          text: res.reason || 'Safety Gate rejected this tag.'
        });
      }
    } catch (err: unknown) {
      setQueueNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to approve suggestion.'
      });
    }
  };

  const handleReject = async (id: string) => {
    setQueueNotice(null);
    try {
      await rejectSuggestion(id);
      setSuggestions(prev => prev.filter(s => s.id !== id));
      setQueueNotice({ type: 'success', text: 'Suggestion rejected.' });
    } catch (err: unknown) {
      setQueueNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to reject suggestion.'
      });
    }
  };

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return catalogItems;
    return catalogItems.filter(item =>
      `${item.title} ${item.brand || ''} ${item.category} ${item.productId || ''}`
        .toLowerCase()
        .includes(q)
    );
  }, [catalogItems, catalogSearch]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2">
              <span className="text-xl sm:text-2xl font-black text-amber-500">
                Blink<span className="text-emerald-700">Me</span>
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider bg-slate-900 text-white px-2 py-0.5 rounded-full">
                Seller Studio
              </span>
            </Link>
          </div>

          <Link
            href="/"
            className="text-xs font-bold px-3.5 py-2 rounded-xl text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition"
          >
            ← Storefront
          </Link>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="Admin sections"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-6 border-t border-slate-100 text-xs font-extrabold text-slate-500 overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`py-3 border-b-2 whitespace-nowrap transition cursor-pointer ${
              activeTab === 'overview'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Analytics Overview
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`py-3 border-b-2 whitespace-nowrap transition cursor-pointer ${
              activeTab === 'catalog'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            Catalog &amp; Add Product
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tag_safety')}
            className={`py-3 border-b-2 whitespace-nowrap transition flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'tag_safety'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent hover:text-slate-900'
            }`}
          >
            <span>AI Tag Safety Queue</span>
            {suggestions.length > 0 && (
              <span className="bg-amber-400 text-slate-950 px-1.5 py-0.2 rounded-full text-[10px]">
                {suggestions.length}
              </span>
            )}
          </button>
        </nav>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-1 space-y-6">
        {/* TAB 1: ANALYTICS OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="blink-fade-up space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-black text-slate-900">Search &amp; Demand Overview</h1>
                <p className="text-xs text-slate-500">
                  Live counters from MongoDB (`stats_daily`) and Redis HyperLogLog
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="city-filter" className="text-xs font-bold text-slate-600">
                  City:
                </label>
                <select
                  id="city-filter"
                  value={selectedCity}
                  onChange={e => {
                    setIsLoadingStats(true);
                    setSelectedCity(e.target.value);
                  }}
                  className="text-xs font-bold bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-slate-800"
                >
                  <option value="All">All Cities</option>
                  {cities.map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>
            </div>

            {statsError && (
              <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                {statsError}
              </div>
            )}

            {/* KPIs */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Searches Today', value: overview?.totalSearchesToday, suffix: '' },
                { label: 'Unique Visitors', value: overview?.uniqueVisitorsToday, suffix: '' },
                { label: 'Zero Results Rate', value: overview?.zeroResultsRatePct, suffix: '%' },
                { label: 'Click Through Rate', value: overview?.clickThroughRatePct, suffix: '%' }
              ].map(kpi => (
                <div key={kpi.label} className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {kpi.label}
                  </span>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900">
                    {isLoadingStats ? '—' : overview ? `${kpi.value}${kpi.suffix}` : 'N/A'}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Live Search Stream */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900">Live Shopper Searches</h2>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Redis Ticker</span>
                </div>
                {overview && overview.liveSearches.length > 0 ? (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {overview.liveSearches.map((s, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs"
                      >
                        <span className="font-bold text-slate-800">&ldquo;{s.query}&rdquo;</span>
                        <span className="text-slate-500 font-medium">
                          {s.hitsCount ?? 0} hits · {s.time}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No live searches recorded yet.
                  </p>
                )}
              </div>

              {/* Zero Result Demand */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-slate-900">Zero-Result Queries</h2>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Stock Opportunities</span>
                </div>
                {overview && overview.zeroResultSearches.length > 0 ? (
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {overview.zeroResultSearches.map((z, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-3 rounded-xl bg-amber-50/70 border border-amber-100 text-xs"
                      >
                        <span className="font-bold text-slate-800">{z.query}</span>
                        <span className="bg-amber-100 text-amber-900 font-bold px-2.5 py-0.5 rounded-full">
                          {z.count} misses
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No zero-result searches recorded today.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CATALOG MANAGEMENT & ASYNC KAFKA INGESTION */}
        {activeTab === 'catalog' && (
          <div className="blink-fade-up grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Add Product Form */}
            <section className="lg:col-span-5 bg-white p-6 rounded-2xl border border-slate-200/80 space-y-5">
              <div>
                <h1 className="text-base font-black text-slate-900">Add Product</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Submits to Kafka (`POST /products`), returning HTTP 202 while workers enrich and index.
                </p>
              </div>

              {formNotice && (
                <div
                  role="status"
                  className={`p-3 rounded-xl text-xs font-semibold border ${
                    formNotice.type === 'success'
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                      : formNotice.type === 'error'
                      ? 'bg-rose-50 text-rose-900 border-rose-200'
                      : 'bg-blue-50 text-blue-900 border-blue-200'
                  }`}
                >
                  {formNotice.text}
                </div>
              )}

              <form onSubmit={handleProductSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label htmlFor="prod-title" className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Product Title *
                  </label>
                  <input
                    id="prod-title"
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    placeholder="e.g. Amul Taaza Toned Milk"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="prod-brand" className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Brand
                    </label>
                    <input
                      id="prod-brand"
                      type="text"
                      value={brand}
                      onChange={e => setBrand(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="prod-cat" className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Category
                    </label>
                    <select
                      id="prod-cat"
                      value={category}
                      onChange={e => setCategory(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                    >
                      {ADMIN_CATEGORIES.map(c => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="prod-size" className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Pack Size
                    </label>
                    <input
                      id="prod-size"
                      type="text"
                      value={packSize}
                      onChange={e => setPackSize(e.target.value)}
                      placeholder="e.g. 500 ml, 1 kg"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="prod-price" className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                      Price (₹) *
                    </label>
                    <input
                      id="prod-price"
                      type="number"
                      min="1"
                      step="any"
                      value={price}
                      onChange={e => setPrice(e.target.value)}
                      placeholder="32"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                      required
                    />
                  </div>
                </div>

                <TagPillGroup
                  tags={tags}
                  onChange={setTags}
                  isLoadingAI={isLoadingAI}
                  onGenerateAI={handleGenerateAI}
                  aiError={aiError}
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm transition disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? 'Submitting to Kafka...' : 'Submit Product'}
                </button>
              </form>
            </section>

            {/* Searchable Product Catalog Table */}
            <section className="lg:col-span-7 bg-white p-6 rounded-2xl border border-slate-200/80 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-black text-slate-900">Catalog Products</h2>
                  <p className="text-xs text-slate-500">
                    Showing {filteredCatalog.length} products from MongoDB
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <SearchIcon className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={e => setCatalogSearch(e.target.value)}
                    placeholder="Filter catalog..."
                    aria-label="Filter catalog products"
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                  />
                </div>
              </div>

              {catalogError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800">
                  {catalogError}
                </div>
              )}

              {catalogLoading ? (
                <div className="py-10 text-center text-xs font-bold text-slate-400">
                  Loading catalog...
                </div>
              ) : filteredCatalog.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No catalog products match your filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 pr-3">Product</th>
                        <th className="py-2.5 px-3">Category</th>
                        <th className="py-2.5 px-3">Price</th>
                        <th className="py-2.5 pl-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCatalog.map((item, idx) => {
                        const status = item.status || 'indexed';
                        return (
                          <tr key={item.productId || item.id || idx} className="hover:bg-slate-50">
                            <td className="py-3 pr-3">
                              <div className="font-bold text-slate-900">{item.title}</div>
                              <div className="text-[11px] text-slate-500">
                                {item.brand || 'Generic'} · {item.pack_size || 'Standard'}
                              </div>
                            </td>
                            <td className="py-3 px-3 text-slate-600 font-medium">{item.category}</td>
                            <td className="py-3 px-3 font-extrabold text-slate-900">
                              ₹{Number(item.price).toFixed(0)}
                            </td>
                            <td className="py-3 pl-3">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  status === 'indexed'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : status === 'enriched'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: AI TAG SAFETY QUEUE */}
        {activeTab === 'tag_safety' && (
          <div className="blink-fade-up space-y-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 flex items-start gap-3">
              <ShieldCheckIcon className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h1 className="text-base font-black text-slate-900">
                  AI Suggested Tags Moderation
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Semantic vector hits become candidates here. Approving runs the Tag Safety Gate before updating MongoDB &amp; Typesense.
                </p>
              </div>
            </div>

            {queueNotice && (
              <div
                role="status"
                className={`p-3.5 rounded-xl text-xs font-bold border ${
                  queueNotice.type === 'success'
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                    : 'bg-rose-50 text-rose-900 border-rose-200'
                }`}
              >
                {queueNotice.text}
              </div>
            )}

            {suggestions.length === 0 ? (
              <div className="bg-white p-10 text-center rounded-2xl border border-slate-200/80 space-y-1">
                <h2 className="text-sm font-extrabold text-slate-800">No pending tag candidates</h2>
                <p className="text-xs text-slate-400">
                  New vector-only shopper query matches will appear here for review.
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {suggestions.map(s => (
                  <div
                    key={s.id}
                    className="bg-white p-4 rounded-2xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-black text-slate-900">&ldquo;{s.query}&rdquo;</span>
                        <span className="text-xs text-slate-500 font-semibold">→ {s.productTitle}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500">
                        <span>{s.category}</span>
                        <span>·</span>
                        <span>{s.clicksCount} hits</span>
                        <span>·</span>
                        <span>{s.distinctShoppers} distinct shoppers</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReject(s.id)}
                        className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                      >
                        <CloseIcon className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApprove(s.id)}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                      >
                        <CheckIcon className="w-3.5 h-3.5 text-white" />
                        <span>Approve &amp; Gate</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
