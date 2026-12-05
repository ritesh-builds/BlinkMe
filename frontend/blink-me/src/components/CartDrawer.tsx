'use client';

import React, { useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useLocation } from '../context/LocationContext';
import { CloseIcon, PlusIcon, MinusIcon, ClockIcon, ShoppingBagIcon } from './Icons';

export function CartDrawer() {
  const { cart, isCartOpen, setIsCartOpen, updateQuantity, subtotal, totalItems, clearCart } = useCart();
  const { currentStore, currentPincode } = useLocation();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCartOpen, setIsCartOpen]);

  if (!isCartOpen) return null;

  const handlingFee = totalItems > 0 ? 2 : 0;
  const grandTotal = subtotal + handlingFee;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
    >
      <div
        className="blink-backdrop-in fixed inset-0 bg-black/50 backdrop-blur-xs"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-8">
        <div className="blink-slide-right w-screen max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-200">
          {/* Drawer Header */}
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5">
              <h2 id="cart-drawer-title" className="text-lg font-black text-slate-900">
                My Cart
              </h2>
              <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                {totalItems} {totalItems === 1 ? 'item' : 'items'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsCartOpen(false)}
              aria-label="Close cart drawer"
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Store & Delivery Estimate Info */}
          <div className="px-6 py-3 bg-emerald-50/80 border-b border-emerald-100 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClockIcon className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="text-xs font-bold text-emerald-900">Estimated delivery: ~10 mins</span>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700 truncate">
              {currentStore.name} ({currentPincode})
            </span>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto p-6 space-y-3">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
                  <ShoppingBagIcon className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-base font-extrabold text-slate-800">Your cart is empty</h3>
                <p className="text-xs text-slate-500 max-w-[230px] mt-1">
                  Add fresh milk, vegetables, or daily essentials from {currentStore.name}.
                </p>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="mt-6 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs transition cursor-pointer"
                >
                  Browse Groceries
                </button>
              </div>
            ) : (
              cart.map(({ product, quantity }) => {
                const id = product.id || product.productId || '';
                const lineTotal = Number(product.price) * quantity;
                return (
                  <div
                    key={id}
                    className="blink-fade-up flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition-colors duration-150"
                  >
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 truncate">{product.title}</h4>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {product.pack_size || 'Standard'} · ₹{Number(product.price).toFixed(0)} each
                      </span>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-black text-slate-900">
                        ₹{lineTotal.toFixed(0)}
                      </span>

                      <div className="flex items-center gap-1.5 bg-emerald-700 text-white rounded-xl px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(id, quantity - 1)}
                          aria-label={`Decrease quantity of ${product.title}`}
                          className="w-4 h-4 flex items-center justify-center hover:opacity-80 cursor-pointer"
                        >
                          <MinusIcon className="w-3 h-3 text-white" />
                        </button>
                        <span className="text-xs font-black min-w-3 text-center">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(id, quantity + 1)}
                          aria-label={`Increase quantity of ${product.title}`}
                          className="w-4 h-4 flex items-center justify-center hover:opacity-80 cursor-pointer"
                        >
                          <PlusIcon className="w-3 h-3 text-white" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bill Details */}
          {cart.length > 0 && (
            <div className="p-6 bg-slate-50 border-t border-slate-200 space-y-4">
              <div className="space-y-2 text-xs font-semibold text-slate-600">
                <div className="flex justify-between">
                  <span>Items total</span>
                  <span className="text-slate-900 font-bold">₹{subtotal.toFixed(0)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Handling charge</span>
                  <span className="text-slate-900 font-bold">₹{handlingFee}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-black text-slate-900">
                  <span>Estimated Total</span>
                  <span className="text-base text-emerald-800">₹{grandTotal.toFixed(0)}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] font-medium text-amber-900">
                Client-side cart preview: saved locally in your browser. Order placement &amp; payment checkout are not connected to a backend yet.
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={clearCart}
                  className="px-4 py-2.5 rounded-2xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-xs transition cursor-pointer"
                >
                  Clear Cart
                </button>
                <button
                  type="button"
                  onClick={() => setIsCartOpen(false)}
                  className="flex-1 py-2.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs transition cursor-pointer"
                >
                  Continue Shopping (₹{grandTotal.toFixed(0)})
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
