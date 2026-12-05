'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useSyncExternalStore } from 'react';
import { DarkStore } from '../lib/types';
import { getDarkStores, resolveStoreByPincode } from '../lib/api';

interface LocationContextType {
  currentStore: DarkStore;
  currentPincode: string;
  isLocationModalOpen: boolean;
  setIsLocationModalOpen: (open: boolean) => void;
  availableStores: DarkStore[];
  storesLoadError: string | null;
  selectStore: (store: DarkStore, pincode?: string) => void;
  setByPincode: (pincode: string) => Promise<{ ok: boolean; error?: string }>;
}

const DEFAULT_STORE: DarkStore = {
  storeId: 'store_delhi_south_01',
  name: 'Hauz Khas Dark Store',
  city: 'Delhi NCR',
  state: 'Delhi',
  pincodes: ['110016', '110017', '110049', '110029']
};

const STORE_STORAGE_KEY = 'blinkme_store';
const PINCODE_STORAGE_KEY = 'blinkme_pincode';
const LOCATION_EVENT = 'blinkme_location_updated';

function subscribeLocation(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(LOCATION_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(LOCATION_EVENT, callback);
  };
}

function getStoreSnapshot(): string {
  try {
    return window.localStorage.getItem(STORE_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function getPincodeSnapshot(): string {
  try {
    return window.localStorage.getItem(PINCODE_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function getEmptyServerSnapshot(): string {
  return '';
}

function subscribeClient(): () => void {
  return () => {};
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [manualModalState, setManualModalState] = useState<boolean | null>(null);
  const [availableStores, setAvailableStores] = useState<DarkStore[]>([DEFAULT_STORE]);
  const [storesLoadError, setStoresLoadError] = useState<string | null>(null);

  const isClient = useSyncExternalStore(subscribeClient, () => true, () => false);
  const rawStore = useSyncExternalStore(subscribeLocation, getStoreSnapshot, getEmptyServerSnapshot);
  const savedPincode = useSyncExternalStore(subscribeLocation, getPincodeSnapshot, getEmptyServerSnapshot);

  const currentStore: DarkStore = useMemo(() => {
    if (!rawStore) return DEFAULT_STORE;
    try {
      const parsed = JSON.parse(rawStore);
      return parsed && parsed.storeId ? parsed : DEFAULT_STORE;
    } catch {
      return DEFAULT_STORE;
    }
  }, [rawStore]);

  const currentPincode = savedPincode || currentStore.pincodes[0] || '110016';

  // Open location prompt automatically on first visit if user hasn't picked a pincode yet
  const isLocationModalOpen =
    manualModalState !== null ? manualModalState : isClient && !savedPincode;

  const setIsLocationModalOpen = (open: boolean) => {
    setManualModalState(open);
  };

  useEffect(() => {
    let active = true;
    getDarkStores()
      .then(stores => {
        if (!active) return;
        if (stores.length > 0) {
          setAvailableStores(stores);
          setStoresLoadError(null);
        }
      })
      .catch(() => {
        if (!active) return;
        setStoresLoadError('Unable to sync live store list from backend; showing default stores.');
      });
    return () => {
      active = false;
    };
  }, []);

  const selectStore = (store: DarkStore, pincode?: string) => {
    const pin = pincode || store.pincodes[0] || '110016';
    try {
      window.localStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(store));
      window.localStorage.setItem(PINCODE_STORAGE_KEY, pin);
      window.dispatchEvent(new Event(LOCATION_EVENT));
    } catch {
      // ignore storage errors
    }
    setManualModalState(false);
  };

  const setByPincode = async (pincode: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const resolved = await resolveStoreByPincode(pincode);
      if (resolved) {
        selectStore(resolved, pincode);
        return { ok: true };
      }
      return {
        ok: false,
        error: 'No BlinkMe dark store delivers to this pincode yet. Try 110016, 560034, or 400053.'
      };
    } catch (err: unknown) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to reach location service.'
      };
    }
  };

  return (
    <LocationContext.Provider
      value={{
        currentStore,
        currentPincode,
        isLocationModalOpen,
        setIsLocationModalOpen,
        availableStores,
        storesLoadError,
        selectStore,
        setByPincode
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (!context) throw new Error('useLocation must be used within LocationProvider');
  return context;
}
