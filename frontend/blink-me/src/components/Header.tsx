'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocation } from '../context/LocationContext';
import { useCart } from '../context/CartContext';
import { SearchIcon, LocationPinIcon, ShoppingBagIcon, CloseIcon, ChevronDownIcon } from './Icons';
import { getSearchSuggestions } from '../lib/api';

interface HeaderProps {
  initialSearchQuery?: string;
  onSearchChange?: (q: string) => void;
  recentSearches?: string[];
  etaLabel?: string;
}

export function Header({
  initialSearchQuery = '',
  onSearchChange,
  recentSearches = [],
  etaLabel = 'Est. 10 mins'
}: HeaderProps) {
  const router = useRouter();
  const { currentStore, currentPincode, setIsLocationModalOpen } = useLocation();
  const { totalItems, subtotal, setIsCartOpen } = useCart();

  // Uncontrolled internal state used only when parent does not supply onSearchChange
  const [localQuery, setLocalQuery] = useState(initialSearchQuery);
  const query = onSearchChange ? initialSearchQuery : localQuery;

  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const desktopContainerRef = useRef<HTMLDivElement>(null);

  const setQueryValue = (next: string) => {
    setActiveIndex(-1);
    if (onSearchChange) {
      onSearchChange(next);
    } else {
      setLocalQuery(next);
    }
  };

  // Debounced prefix autocomplete with AbortController
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const list = await getSearchSuggestions(trimmed, currentStore.storeId, controller.signal);
      if (!controller.signal.aborted) {
        setSuggestions(list);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, currentStore.storeId]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (desktopContainerRef.current && !desktopContainerRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const dropdownItems = useMemo(() => {
    const trimmed = query.trim();
    if (trimmed.length >= 2) {
      return suggestions.map(text => ({ label: text, kind: 'suggestion' as const }));
    }
    if (trimmed.length === 0 && recentSearches.length > 0) {
      return recentSearches.slice(0, 5).map(text => ({ label: text, kind: 'recent' as const }));
    }
    return [];
  }, [query, suggestions, recentSearches]);

  const handleSelectItem = (value: string) => {
    setQueryValue(value);
    setShowDropdown(false);
    if (!onSearchChange) {
      router.push(`/search?q=${encodeURIComponent(value)}`);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && dropdownItems[activeIndex]) {
      handleSelectItem(dropdownItems[activeIndex].label);
      return;
    }
    setShowDropdown(false);
    if (!onSearchChange && query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || dropdownItems.length === 0) {
      if (e.key === 'Escape') setShowDropdown(false);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex(prev => (prev + 1) % dropdownItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex(prev => (prev <= 0 ? dropdownItems.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
      setActiveIndex(-1);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-18 gap-3 sm:gap-5">
          {/* Brand Logo & Delivery Location */}
          <div className="flex items-center gap-3 sm:gap-5 min-w-0">
            <Link href="/" className="flex items-center gap-1.5 shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-600 rounded-lg">
              <span className="text-xl sm:text-2xl font-black tracking-tight text-amber-500">
                Blink<span className="text-emerald-700">Me</span>
              </span>
              <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                {etaLabel}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setIsLocationModalOpen(true)}
              className="flex items-center gap-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-2xl transition text-left min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600"
              aria-label={`Change delivery location, currently ${currentStore.name} ${currentPincode}`}
            >
              <div className="w-6 h-6 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                <LocationPinIcon className="w-3.5 h-3.5 text-emerald-700" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 leading-none">
                  Deliver to
                </span>
                <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1 leading-tight mt-0.5">
                  <span className="max-w-[110px] sm:max-w-[175px] truncate">
                    {currentStore.name} ({currentPincode})
                  </span>
                  <ChevronDownIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Search Bar */}
          <div ref={desktopContainerRef} className="relative flex-1 max-w-2xl hidden md:block">
            <form onSubmit={handleSearchSubmit} role="search" className="relative">
              <label htmlFor="desktop-grocery-search" className="sr-only">
                Search groceries in English, Hindi, or Hinglish
              </label>
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <SearchIcon className="w-4 h-4 text-slate-400" />
              </div>
              <input
                id="desktop-grocery-search"
                type="search"
                value={query}
                onFocus={() => setShowDropdown(true)}
                onKeyDown={handleKeyDown}
                onChange={e => {
                  setQueryValue(e.target.value);
                  setShowDropdown(true);
                }}
                aria-autocomplete="list"
                aria-expanded={showDropdown && dropdownItems.length > 0}
                placeholder='Search "doodh", "aaloo", "बटाटा", "kanda", "amul 60 se kam"...'
                className="w-full pl-11 pr-10 py-2.5 rounded-2xl bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition outline-hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQueryValue('');
                    setSuggestions([]);
                  }}
                  aria-label="Clear search query"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              )}
            </form>

            {showDropdown && dropdownItems.length > 0 && (
              <div
                role="listbox"
                className="blink-dropdown-in absolute top-full left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50"
              >
                <div className="px-3.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {dropdownItems[0].kind === 'recent' ? 'Recent Searches' : 'Suggestions'}
                </div>
                {dropdownItems.map((item, idx) => (
                  <button
                    key={`${item.kind}-${item.label}-${idx}`}
                    type="button"
                    role="option"
                    aria-selected={activeIndex === idx}
                    onClick={() => handleSelectItem(item.label)}
                    className={`w-full px-4 py-2 text-left text-sm font-semibold flex items-center gap-3 transition cursor-pointer ${
                      activeIndex === idx
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <SearchIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Seller/Admin Entry & Cart Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/admin"
              className="px-3 py-2 rounded-2xl text-xs font-bold text-slate-700 hover:text-emerald-800 hover:bg-slate-100 border border-slate-200 transition hidden sm:inline-flex items-center"
            >
              Seller Admin
            </Link>

            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              aria-label={`Open cart with ${totalItems} items`}
              className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white px-3.5 py-2 rounded-2xl font-bold text-sm transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              <div className="relative">
                <ShoppingBagIcon className="w-5 h-5 text-white" />
                {totalItems > 0 && (
                  <span
                    key={totalItems}
                    className="blink-pop absolute -top-2 -right-2 bg-amber-400 text-slate-950 text-[10px] font-black w-4 h-4 rounded-full flex items-center justify-center"
                  >
                    {totalItems}
                  </span>
                )}
              </div>
              <div className="flex flex-col text-left leading-none">
                {totalItems > 0 ? (
                  <>
                    <span className="text-[10px] font-bold uppercase opacity-90">
                      {totalItems} {totalItems === 1 ? 'item' : 'items'}
                    </span>
                    <span className="text-xs font-black">₹{subtotal.toFixed(0)}</span>
                  </>
                ) : (
                  <span className="text-xs font-black">Cart</span>
                )}
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Full-Width Search Row */}
        <div className="pb-3 md:hidden flex items-center gap-2">
          <form onSubmit={handleSearchSubmit} role="search" className="relative flex-1">
            <label htmlFor="mobile-grocery-search" className="sr-only">
              Search groceries
            </label>
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
              <SearchIcon className="w-4 h-4 text-slate-400" />
            </div>
            <input
              id="mobile-grocery-search"
              type="search"
              value={query}
              onChange={e => setQueryValue(e.target.value)}
              placeholder='Search "doodh", "aaloo", "बटाटा"...'
              className="w-full pl-10 pr-9 py-2.5 rounded-2xl bg-slate-100 border border-slate-200 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-hidden focus:bg-white focus:border-emerald-600"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQueryValue('');
                  setSuggestions([]);
                }}
                aria-label="Clear mobile search"
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            )}
          </form>
          <Link
            href="/admin"
            className="px-3 py-2.5 rounded-2xl text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 shrink-0"
          >
            Admin
          </Link>
        </div>
      </div>
    </header>
  );
}
