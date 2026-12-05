'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { DarkStore } from '../lib/types';
import { getDarkStores, resolveStoreByPincode } from '../lib/api';

interface LocationContextType {
  currentStore: DarkStore;
  currentPincode: string;
  isLocationModalOpen: boolean;
  setIsLocationModalOpen: (open: boolean) => void;
  availableStores: DarkStore[];
  selectStore: (store: DarkStore, pincode?: string) => void;
  setByPincode: (pincode: string) => Promise<boolean>;
}

const DEFAULT_STORE: DarkStore = {
  storeId: 'store_delhi_south_01',
  name: 'Hauz Khas Dark Store',
  city: 'Delhi NCR',
  pincodes: ['110016', '110017', '110049'],
  address: 'Plot 4, Aurobindo Marg, Hauz Khas'
};

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [currentStore, setCurrentStore] = useState<DarkStore>(DEFAULT_STORE);
  const [currentPincode, setCurrentPincode] = useState<string>('110016');
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [availableStores, setAvailableStores] = useState<DarkStore[]>([DEFAULT_STORE]);

  useEffect(() => {
    getDarkStores().then(stores => {
      if (stores && stores.length > 0) {
        setAvailableStores(stores);
      }
    });

    try {
      const savedStore = localStorage.getItem('blinkme_store');
      const savedPincode = localStorage.getItem('blinkme_pincode');
      if (savedStore) {
        setCurrentStore(JSON.parse(savedStore));
      }
      if (savedPincode) {
        setCurrentPincode(savedPincode);
      } else {
        // First visit: trigger location prompt modal
        setIsLocationModalOpen(true);
      }
    } catch {
      // Ignore
    }
  }, []);

  const selectStore = (store: DarkStore, pincode?: string) => {
    setCurrentStore(store);
    const pin = pincode || store.pincodes[0] || '110016';
    setCurrentPincode(pin);
    try {
      localStorage.setItem('blinkme_store', JSON.stringify(store));
      localStorage.setItem('blinkme_pincode', pin);
    } catch {}
    setIsLocationModalOpen(false);
  };

  const setByPincode = async (pincode: string): Promise<boolean> => {
    const resolved = await resolveStoreByPincode(pincode);
    if (resolved) {
      selectStore(resolved, pincode);
      return true;
    }
    return false;
  };

  return (
    <LocationContext.Provider
      value={{
        currentStore,
        currentPincode,
        isLocationModalOpen,
        setIsLocationModalOpen,
        availableStores,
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

