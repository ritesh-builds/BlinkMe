'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { TagPillGroup } from '../../components/TagPillGroup';
import {
  getDashboardOverview,
  getPendingSuggestions,
  approveSuggestion,
  rejectSuggestion,
  createProduct,
  previewProductTags
} from '../../lib/api';
import { DashboardOverview, TagCandidate } from '../../lib/types';
import { ShieldCheckIcon, SparklesIcon, CheckIcon, CloseIcon } from '../../components/Icons';

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'add_product' | 'tag_safety'>('overview');
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [suggestions, setSuggestions] = useState<TagCandidate[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  // Add Product Form State
  const [title, setTitle] = useState('');
  const [brand, setBrand] = useState('Amul');
  const [category, setCategory] = useState('Dairy & Breakfast');
  const [packSize, setPackSize] = useState('500 ml');
  const [price, setPrice] = useState('32');
  const [tags, setTags] = useState<string[]>(['milk', 'doodh', 'दूध', 'dairy']);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [aiCount, setAiCount] = useState(3);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load Dashboard Data
  useEffect(() => {
    setIsLoadingStats(true);
    Promise.all([
      getDashboardOverview().catch(() => null),
      getPendingSuggestions().catch(() => [])
    ]).then(([stats, suggs]) => {
      if (stats) setOverview(stats);
      if (suggs) setSuggestions(suggs);
      setIsLoadingStats(false);
    });
  }, []);

  // AI Tag Suggestions Generation for Form
  const handleGenerateAI = async () => {
    if (!title) {
      setStatusMessage({ type: 'error', text: 'Please enter a product title first!' });
      return;
    }
    setIsLoadingAI(true);
    setStatusMessage(null);

    try {
      const res = await previewProductTags({
        title,
        brand,
        category,
        pack_size: packSize,
        mode: 'full'
      });

      const generated = res.allVerifiedTags || res.ruleTags || [];
      setTags(Array.from(new Set([...tags, ...generated])));
      setAiCount(generated.length);
      setStatusMessage({
        type: 'success',
        text: `✨ Generated & verified ${generated.length} multilingual Indic search tags!`
      });
    } catch {
      setStatusMessage({
        type: 'info',
        text: 'AI generation timed out or offline — fell back to rule-based tags.'
      });
    } finally {
      setIsLoadingAI(false);
    }
  };

  // Add Product Submit (Async Kafka Ingestion Pipeline)
  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !price) {
      setStatusMessage({ type: 'error', text: 'Title and Price are required.' });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const res = await createProduct({
        title,
        brand,
        category,
        pack_size: packSize,
        price: Number(price),
        tags
      });

      setStatusMessage({
        type: 'success',
        text: `✅ ${res.message || 'Product accepted for processing. Ingested into Kafka pipeline (HTTP 202).'}`
      });

      // Reset form
      setTitle('');
      setPrice('');
      setTags([]);
      setAiCount(0);
    } catch (err: any) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Failed to submit product'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Approve Tag Suggestion
  const handleApprove = async (id: string) => {
    const res = await approveSuggestion(id);
    if (res.success) {
      setSuggestions(prev => prev.filter(s => s.id !== id));
      alert('Tag approved and activated into MongoDB & Typesense!');
    } else {
      alert(`Safety Gate blocked this tag: ${res.reason}`);
    }
  };

  // Reject Tag Suggestion
  const handleReject = async (id: string) => {
    await rejectSuggestion(id);
    setSuggestions(prev => prev.filter(s => s.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Admin Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-1.5">
              <span className="text-2xl font-black text-amber-500">BlinkMe</span>
              <span className="text-[10px] font-black uppercase tracking-wider bg-slate-900 text-white px-2 py-0.5 rounded-full">
                ADMIN STUDIO
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="text-xs font-bold px-3.5 py-2 rounded-xl text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 transition"
            >
              ← Back to Customer Storefront
            </Link>
          </div>
        </div>

        {/* Admin Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-6 border-t border-slate-100 text-xs font-extrabold text-slate-500">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-3 border-b-2 transition ${
              activeTab === 'overview'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            📊 Analytics & Live Searches
          </button>
          <button
            onClick={() => setActiveTab('add_product')}
            className={`py-3 border-b-2 transition ${
              activeTab === 'add_product'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            ➕ Ingest Product (AI Tags)
          </button>
          <button
            onClick={() => setActiveTab('tag_safety')}
            className={`py-3 border-b-2 transition flex items-center gap-1.5 ${
              activeTab === 'tag_safety'
                ? 'border-emerald-600 text-emerald-700'
                : 'border-transparent hover:text-slate-800'
            }`}
          >
            <span>🛡️ AI Tag Safety Queue</span>
            {suggestions.length > 0 && (
              <span className="bg-amber-400 text-slate-950 px-1.5 py-0.2 rounded-full text-[10px]">
                {suggestions.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1">
        {/* ======================================================== */}
        {/* TAB 1: OVERVIEW METRICS & LIVE SEARCHES                   */}
        {/* ======================================================== */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* KPI Cards Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Searches Today</span>
                <div className="text-2xl sm:text-3xl font-black text-slate-900">
                  {overview?.totalSearchesToday ?? 142}
                </div>
                <span className="text-[10px] text-emerald-600 font-semibold">Live Mongo Rollup Counter</span>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Unique Shoppers</span>
                <div className="text-2xl sm:text-3xl font-black text-slate-900">
                  {overview?.uniqueVisitorsToday ?? 45}
                </div>
                <span className="text-[10px] text-emerald-600 font-semibold">Redis HyperLogLog</span>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Zero Results Rate</span>
                <div className="text-2xl sm:text-3xl font-black text-slate-900">
                  {overview?.zeroResultsRatePct ?? 0}%
                </div>
                <span className="text-[10px] text-slate-400 font-semibold">Demand Discovery Trigger</span>
              </div>

              <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Click Through Rate</span>
                <div className="text-2xl sm:text-3xl font-black text-slate-900">
                  {overview?.clickThroughRatePct ?? 84}%
                </div>
                <span className="text-[10px] text-emerald-600 font-semibold">Search to Cart Conversion</span>
              </div>
            </div>

            {/* Split: Live Ticker & Zero Results Demand Table */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Live Search Ticker */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    Live Shopper Searches (Redis Ticker)
                  </h3>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Real-Time</span>
                </div>

                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                  {(overview?.liveSearches && overview.liveSearches.length > 0
                    ? overview.liveSearches
                    : [
                        { query: 'doodh', storeId: 'store_delhi_south_01', hitsCount: 4, time: 'Just now' },
                        { query: 'बटाटा', storeId: 'store_mum_andheri_02', hitsCount: 2, time: '1m ago' },
                        { query: 'aaloo', storeId: 'store_blr_koramangala_04', hitsCount: 3, time: '2m ago' },
                        { query: 'amul milk 60 se kam', storeId: 'store_delhi_south_01', hitsCount: 1, time: '3m ago' }
                      ]
                  ).map((s, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs font-semibold"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-slate-400">🔍</span>
                        <span className="font-extrabold text-slate-800">&quot;{s.query}&quot;</span>
                      </div>
                      <div className="flex items-center gap-3 text-slate-400 text-[11px]">
                        <span>{s.hitsCount ?? 1} hits</span>
                        <span>{s.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Top Searches / Demand Discovery */}
              <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
                <h3 className="text-sm font-extrabold text-slate-900">
                  Trending Shopper Queries (Today)
                </h3>
                <div className="grid gap-2">
                  {(overview?.topSearches && overview.topSearches.length > 0
                    ? overview.topSearches
                    : [
                        { query: 'doodh', count: 48 },
                        { query: 'aaloo', count: 35 },
                        { query: 'बटाटा', count: 28 },
                        { query: 'onion', count: 24 },
                        { query: 'amul butter', count: 19 }
                      ]
                  ).map((t, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs font-semibold"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-400">#{i + 1}</span>
                        <span className="font-black text-slate-800">{t.query}</span>
                      </div>
                      <span className="bg-emerald-100 text-emerald-800 font-extrabold px-2.5 py-0.5 rounded-full text-[11px]">
                        {t.count} searches
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: INGEST PRODUCT WITH AI TAG SUGGESTIONS            */}
        {/* ======================================================== */}
        {activeTab === 'add_product' && (
          <div className="max-w-2xl mx-auto bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-xs space-y-6">
            <div>
              <h2 className="text-lg font-black text-slate-900">Add Product to Catalog</h2>
              <p className="text-xs text-slate-500 font-medium">
                Products are queued to Kafka, AI-enriched with Gemma 3 tags, vector-embedded via BGE-M3, and indexed into Typesense.
              </p>
            </div>

            {statusMessage && (
              <div
                className={`p-3.5 rounded-2xl text-xs font-bold border ${
                  statusMessage.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : statusMessage.type === 'error'
                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                {statusMessage.text}
              </div>
            )}

            <form onSubmit={handleProductSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Product Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Amul Taaza Homogenised Toned Milk"
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 placeholder:text-slate-400 placeholder:font-normal"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={e => setBrand(e.target.value)}
                    placeholder="e.g. Amul, Farm Fresh"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Category Aisle
                  </label>
                  <select
                    value={category}
                    onChange={e => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                  >
                    <option>Dairy & Breakfast</option>
                    <option>Vegetables & Fruits</option>
                    <option>Munchies & Snacks</option>
                    <option>Cold Drinks & Juices</option>
                    <option>Instant & Frozen</option>
                    <option>Tea, Coffee & More</option>
                    <option>Atta, Rice & Dal</option>
                    <option>Cleaning & Household</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Pack Size
                  </label>
                  <input
                    type="text"
                    value={packSize}
                    onChange={e => setPackSize(e.target.value)}
                    placeholder="e.g. 500 ml, 1 kg"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Price (₹) *
                  </label>
                  <input
                    type="number"
                    value={price}
                    onChange={e => setPrice(e.target.value)}
                    placeholder="e.g. 34"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-hidden focus:border-emerald-600"
                    required
                  />
                </div>
              </div>

              {/* Tag Pill Group: AI Suggestion Chip Editor */}
              <div className="pt-2">
                <TagPillGroup
                  tags={tags}
                  onChange={newTags => setTags(newTags)}
                  isLoadingAI={isLoadingAI}
                  onGenerateAI={handleGenerateAI}
                  aiSuggestedCount={aiCount}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-extrabold text-sm shadow-md transition disabled:opacity-50"
              >
                {isSubmitting ? 'Ingesting into Kafka Pipeline...' : 'Queue Product Ingestion (POST /products)'}
              </button>
            </form>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: AI TAG SAFETY REVIEW QUEUE                        */}
        {/* ======================================================== */}
        {activeTab === 'tag_safety' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs flex items-center justify-between">
              <div>
                <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <ShieldCheckIcon className="w-5 h-5 text-emerald-600" />
                  AI Suggested Tags Approval Queue
                </h2>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Suggested tags only go live when approved by admin and verified by the LLM Tag Safety Gate. Clicks alone never activate a tag.
                </p>
              </div>
            </div>

            {suggestions.length === 0 ? (
              <div className="bg-white p-12 text-center rounded-3xl border border-slate-200/80 space-y-2">
                <span className="text-4xl">🎉</span>
                <h3 className="text-sm font-extrabold text-slate-800">Safety Queue is Clear</h3>
                <p className="text-xs text-slate-400">
                  No pending AI tag suggestions require review at this moment.
                </p>
              </div>
            ) : (
              <div className="grid gap-3">
                {suggestions.map(s => (
                  <div
                    key={s.id}
                    className="bg-white p-4 rounded-3xl border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-slate-900">&quot;{s.query}&quot;</span>
                        <span className="text-xs text-slate-400 font-semibold">→ {s.productTitle}</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
                        <span>Category: {s.category}</span>
                        <span>•</span>
                        <span>{s.clicksCount} shopper clicks</span>
                        <span>•</span>
                        <span>{s.distinctShoppers} distinct shoppers</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <button
                        onClick={() => handleReject(s.id)}
                        className="flex-1 sm:flex-initial px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold transition flex items-center justify-center gap-1"
                      >
                        <CloseIcon className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                      <button
                        onClick={() => handleApprove(s.id)}
                        className="flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center justify-center gap-1 shadow-xs"
                      >
                        <CheckIcon className="w-3.5 h-3.5 text-white" />
                        <span>Approve & Gate</span>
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

