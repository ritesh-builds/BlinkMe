'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocation } from '../context/LocationContext';
import { useCart } from '../context/CartContext';
import { SearchIcon, LocationPinIcon, ShoppingBagIcon, CloseIcon, ChevronDownIcon } from './Icons';
import { getSearchSuggestions } from '../lib/api';

interface HeaderProps {
  initialSearchQuery?: string;
  onSearchChange?: (q: string) => void;
}

export function Header({ initialSearchQuery = '', onSearchChange }: HeaderProps) {
  const router = useRouter();
  const { currentStore, currentPincode, setIsLocationModalOpen } = useLocation();
  const { totalItems, subtotal, setIsCartOpen } = useCart();

  const [query, setQuery] = useState(initialSearchQuery);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(initialSearchQuery);
  }, [initialSearchQuery]);

  // Debounced search autocomplete suggestions
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      const list = await getSearchSuggestions(query, currentStore.storeId);
      setSuggestions(list);
    }, 180);

    return () => clearTimeout(timer);
  }, [query, currentStore.storeId]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    if (onSearchChange) {
      onSearchChange(query);
    } else {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleSelectSuggestion = (s: string) => {
    setQuery(s);
    setShowSuggestions(false);
    if (onSearchChange) {
      onSearchChange(s);
    } else {
      router.push(`/search?q=${encodeURIComponent(s)}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 gap-3 sm:gap-6">
          {/* Logo & Delivery Location */}
          <div className="flex items-center gap-4 sm:gap-6">
            <Link href="/" className="flex items-center gap-1.5 shrink-0 group">
              <span className="text-2xl sm:text-3xl font-black tracking-tight text-amber-500 group-hover:opacity-90 transition">
                Blink<span className="text-emerald-700">Me</span>
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full shadow-xs">
                10-MIN
              </span>
            </Link>

            {/* Location Pill */}
            <button
              onClick={() => setIsLocationModalOpen(true)}
              className="flex items-center gap-2.5 bg-slate-50 hover:bg-slate-100/90 active:scale-98 border border-slate-200/80 px-3.5 py-2 rounded-2xl transition text-left shrink-0"
              title="Click to change location / dark store"
            >
              <div className="w-7 h-7 rounded-xl bg-emerald-100/70 flex items-center justify-center shrink-0">
                <LocationPinIcon className="w-4 h-4 text-emerald-700" />
              </div>
              <div className="flex flex-col pr-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                  Delivery to
                </span>
                <span className="text-xs font-extrabold text-slate-800 flex items-center gap-1 leading-tight mt-0.5">
                  <span className="max-w-[130px] sm:max-w-[180px] truncate">{currentStore.name} ({currentPincode})</span>
                  <ChevronDownIcon className="w-3.5 h-3.5 text-slate-400" />
                </span>
              </div>
            </button>
          </div>

          {/* Search Bar with Autocomplete Dropdown */}
          <div ref={searchContainerRef} className="relative flex-1 max-w-2xl hidden md:block">
            <form onSubmit={handleSearchSubmit} className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <SearchIcon className="w-4 h-4 text-slate-400" />
              </div>
              <input
                type="text"
                value={query}
                onFocus={() => setShowSuggestions(true)}
                onChange={e => {
                  setQuery(e.target.value);
                  setShowSuggestions(true);
                  if (onSearchChange) onSearchChange(e.target.value);
                }}
                placeholder='Search "doodh", "aaloo", "बटाटा", "chai", "amul milk 60 se kam"...'
                className="w-full pl-11 pr-10 py-3 rounded-2xl bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-emerald-600 focus:ring-3 focus:ring-emerald-600/10 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition outline-hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSuggestions([]);
                    if (onSearchChange) onSearchChange('');
                  }}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              )}
            </form>

            {/* Suggestions Dropdown */}
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-100">
                <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Quick Suggestions
                </div>
                {suggestions.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectSuggestion(item)}
                    className="w-full px-4 py-2 text-left text-sm font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-800 flex items-center gap-3 transition"
                  >
                    <SearchIcon className="w-3.5 h-3.5 text-slate-400" />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Header Controls: Admin Link & Cart Button */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/admin"
              className="px-3.5 py-2 rounded-2xl text-xs font-bold text-slate-700 hover:text-emerald-700 hover:bg-slate-100 border border-slate-200 transition hidden sm:flex items-center gap-1.5"
            >
              <span>⚙️ Admin Center</span>
            </Link>

            {/* Blinkit-Style Floating Cart Trigger */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="flex items-center gap-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white px-4 py-2.5 rounded-2xl font-bold text-sm shadow-md shadow-emerald-600/20 transition"
            >
              <div className="relative">
                <ShoppingBagIcon className="w-5 h-5 text-white" />
                {totalItems > 0 && (
                  <span className="absolute -top-2 -right-2 bg-amber-400 text-slate-900 text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                    {totalItems}
                  </span>
                )}
              </div>
              <div className="flex flex-col text-left leading-none">
                {totalItems > 0 ? (
                  <>
                    <span className="text-[10px] font-extrabold uppercase opacity-90">{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
                    <span className="text-xs font-black">₹{subtotal.toFixed(0)}</span>
                  </>
                ) : (
                  <span className="text-xs font-black">My Cart</span>
                )}
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Full-width Search Bar */}
        <div className="pb-3 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <SearchIcon className="w-4 h-4 text-slate-400" />
            </div>
            <input
              type="text"
              value={query}
              onChange={e => {
                setQuery(e.target.value);
                if (onSearchChange) onSearchChange(e.target.value);
              }}
              placeholder='Search "doodh", "aaloo", "बटाटा", "chai"...'
              className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-slate-100 border border-slate-200 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-hidden"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  if (onSearchChange) onSearchChange('');
                }}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            )}
          </form>
        </div>
      </div>
    </header>
  );
}

