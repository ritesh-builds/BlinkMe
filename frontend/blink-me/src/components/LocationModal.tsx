'use client';

import React, { useState, useEffect } from 'react';
import { useLocation } from '../context/LocationContext';
import { CloseIcon, LocationPinIcon, CheckIcon } from './Icons';

export function LocationModal() {
  const {
    isLocationModalOpen,
    setIsLocationModalOpen,
    currentStore,
    currentPincode,
    availableStores,
    storesLoadError,
    selectStore,
    setByPincode
  } = useLocation();

  const [inputPincode, setInputPincode] = useState('');
  const [storeFilter, setStoreFilter] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const filteredStores = availableStores.filter(store => {
    const q = storeFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      store.name.toLowerCase().includes(q) ||
      store.city.toLowerCase().includes(q) ||
      (store.state || '').toLowerCase().includes(q) ||
      store.pincodes.some(p => p.includes(q))
    );
  });

  useEffect(() => {
    if (!isLocationModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsLocationModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLocationModalOpen, setIsLocationModalOpen]);

  if (!isLocationModalOpen) return null;

  const handlePincodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputPincode.trim();
    if (!cleaned || cleaned.length !== 6) {
      setErrorMsg('Please enter a valid 6-digit Indian pincode.');
      return;
    }
    setIsVerifying(true);
    setErrorMsg('');
    const result = await setByPincode(cleaned);
    setIsVerifying(false);

    if (!result.ok) {
      setErrorMsg(result.error || 'No dark store services this pincode.');
    } else {
      setInputPincode('');
    }
  };

  return (
    <div
      className="blink-backdrop-in fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-modal-title"
      onClick={e => {
        if (e.target === e.currentTarget) setIsLocationModalOpen(false);
      }}
    >
      <div className="blink-modal-in relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-50 flex items-center justify-center">
              <LocationPinIcon className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 id="location-modal-title" className="text-base font-extrabold text-slate-900 leading-tight">
                Select Delivery Location
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Pick a pincode or dark store to view local grocery inventory
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsLocationModalOpen(false)}
            aria-label="Close location selector"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {storesLoadError && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
              {storesLoadError}
            </div>
          )}

          {/* Pincode Search Form */}
          <form onSubmit={handlePincodeSubmit} className="space-y-2">
            <label htmlFor="pincode-input" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Enter 6-Digit Pincode
            </label>
            <div className="flex gap-2">
              <input
                id="pincode-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={inputPincode}
                onChange={e => {
                  setInputPincode(e.target.value.replace(/\D/g, ''));
                  setErrorMsg('');
                }}
                placeholder="e.g. 110016, 560034, 400053"
                className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/15 text-sm font-semibold tracking-wide text-slate-900 placeholder:text-slate-400 placeholder:font-normal"
              />
              <button
                type="submit"
                disabled={isVerifying}
                className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition disabled:opacity-50 cursor-pointer"
              >
                {isVerifying ? 'Checking...' : 'Apply'}
              </button>
            </div>
            {errorMsg && (
              <p role="alert" className="text-xs text-rose-600 font-semibold mt-1">
                {errorMsg}
              </p>
            )}
          </form>

          {/* Active Dark Stores */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="block text-xs font-bold text-slate-500 uppercase tracking-wider">
                Or Choose an Active Dark Store ({filteredStores.length})
              </span>
              <input
                type="search"
                value={storeFilter}
                onChange={e => setStoreFilter(e.target.value)}
                placeholder="Filter city (e.g. Gurugram, Hisar)..."
                aria-label="Filter dark stores by city or pincode"
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 w-48 focus:outline-hidden focus:border-emerald-600"
              />
            </div>
            <div className="grid gap-2.5 max-h-60 overflow-y-auto pr-1">
              {filteredStores.map(store => {
                const isSelected = currentStore.storeId === store.storeId;
                return (
                  <button
                    key={store.storeId}
                    type="button"
                    onClick={() => selectStore(store)}
                    className={`flex items-start justify-between p-3.5 rounded-2xl text-left border transition cursor-pointer ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-600/10'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-900">{store.name}</span>
                        <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                          {store.city}
                        </span>
                      </div>
                      {(store.address || store.state) && (
                        <p className="text-xs text-slate-500">
                          {store.address || `${store.city}, ${store.state}`}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1 pt-1">
                        {store.pincodes.map(pin => (
                          <span
                            key={pin}
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                              currentPincode === pin
                                ? 'bg-emerald-700 text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {pin}
                          </span>
                        ))}
                      </div>
                    </div>
                    {isSelected && (
                      <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckIcon className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Search & inventory update per selected dark store</span>
          <button
            type="button"
            onClick={() => setIsLocationModalOpen(false)}
            className="font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
