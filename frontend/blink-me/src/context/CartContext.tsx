'use client';

import React, { createContext, useContext, useState, useMemo, useSyncExternalStore } from 'react';
import { Product, CartItem } from '../lib/types';
import { sendAnalyticsEvent } from '../lib/api';

interface CartContextType {
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, storeContext?: { storeId?: string; city?: string }) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  subtotal: number;
}

const CART_STORAGE_KEY = 'blinkme_cart';
const CART_EVENT = 'blinkme_cart_updated';

function subscribeCart(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(CART_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(CART_EVENT, callback);
  };
}

function getCartSnapshot(): string {
  try {
    return window.localStorage.getItem(CART_STORAGE_KEY) || '[]';
  } catch {
    return '[]';
  }
}

function getCartServerSnapshot(): string {
  return '[]';
}

function writeCartStorage(items: CartItem[]): void {
  try {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [isCartOpen, setIsCartOpen] = useState(false);

  const rawCart = useSyncExternalStore(
    subscribeCart,
    getCartSnapshot,
    getCartServerSnapshot
  );

  const cart: CartItem[] = useMemo(() => {
    try {
      const parsed = JSON.parse(rawCart);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [rawCart]);

  const addToCart = (product: Product, storeContext?: { storeId?: string; city?: string }) => {
    const id = product.id || product.productId;
    if (!id) return;

    const existing = cart.find(item => (item.product.id || item.product.productId) === id);
    const nextCart = existing
      ? cart.map(item =>
          (item.product.id || item.product.productId) === id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      : [...cart, { product, quantity: 1 }];

    writeCartStorage(nextCart);

    sendAnalyticsEvent({
      type: 'add_to_cart',
      productId: id,
      storeId: storeContext?.storeId,
      city: storeContext?.city
    });
  };

  const removeFromCart = (productId: string) => {
    writeCartStorage(
      cart.filter(item => (item.product.id || item.product.productId) !== productId)
    );
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    writeCartStorage(
      cart.map(item =>
        (item.product.id || item.product.productId) === productId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => writeCartStorage([]);

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + Number(item.product.price) * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        subtotal
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
}
