'use client';

import React, { useState } from 'react';
import { useLocation } from '../context/LocationContext';
import { CloseIcon, LocationPinIcon, CheckIcon } from './Icons';

export function LocationModal() {
  const {
    isLocationModalOpen,
    setIsLocationModalOpen,
    currentStore,
    currentPincode,
    availableStores,
    selectStore,
    setByPincode
  } = useLocation();

  const [inputPincode, setInputPincode] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  if (!isLocationModalOpen) return null;

  const handlePincodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputPincode || inputPincode.trim().length !== 6) {
      setErrorMsg('Please enter a valid 6-digit Indian pincode');
      return;
    }
    setIsVerifying(true);
    setErrorMsg('');
    const success = await setByPincode(inputPincode.trim());
    setIsVerifying(false);

    if (!success) {
      setErrorMsg('No dark store currently delivers to this pincode. Try 110016, 560034, or 400053.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs transition">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-emerald-50 flex items-center justify-center">
              <LocationPinIcon className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900 leading-tight">Delivery Location</h3>
              <p className="text-xs text-slate-500 font-medium">BlinkMe delivers from the nearest 10-min dark store</p>
            </div>
          </div>
          <button
            onClick={() => setIsLocationModalOpen(false)}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Pincode Search Form */}
          <form onSubmit={handlePincodeSubmit} className="space-y-2">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Enter Delivery Pincode
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={inputPincode}
                onChange={e => {
                  setInputPincode(e.target.value.replace(/\D/g, ''));
                  setErrorMsg('');
                }}
                placeholder="e.g. 110016, 560034, 400053"
                className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 focus:outline-hidden focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/10 text-sm font-semibold tracking-wide text-slate-900 placeholder:text-slate-400 placeholder:font-normal"
              />
              <button
                type="submit"
                disabled={isVerifying}
                className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold text-sm shadow-xs transition disabled:opacity-50"
              >
                {isVerifying ? 'Checking...' : 'Apply'}
              </button>
            </div>
            {errorMsg && (
              <p className="text-xs text-rose-600 font-semibold mt-1.5 flex items-center gap-1">
                ⚠️ {errorMsg}
              </p>
            )}
          </form>

          {/* Quick Select Popular Dark Stores */}
          <div className="space-y-3">
            <span className="block text-xs font-bold text-slate-400 uppercase tracking-wider">
              Or Select Active Dark Store
            </span>
            <div className="grid gap-2.5 max-h-60 overflow-y-auto pr-1">
              {availableStores.map(store => {
                const isSelected = currentStore.storeId === store.storeId;
                return (
                  <button
                    key={store.storeId}
                    onClick={() => selectStore(store)}
                    className={`flex items-start justify-between p-3.5 rounded-2xl text-left border transition ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-600/10'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/80'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">{store.name}</span>
                        <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                          {store.city}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-normal">{store.address}</p>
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
                      <div className="w-5 h-5 rounded-full bg-emerald-600 flex items-center justify-center text-white shrink-0 mt-0.5">
                        <CheckIcon className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span className="font-medium">Hyperlocal inventory updates live per store</span>
          <button
            onClick={() => setIsLocationModalOpen(false)}
            className="font-bold text-emerald-700 hover:text-emerald-800"
          >
            Confirm & Continue
          </button>
        </div>
      </div>
    </div>
  );
}

