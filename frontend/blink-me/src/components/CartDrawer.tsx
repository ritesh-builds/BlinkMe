'use client';

import React from 'react';
import { useCart } from '../context/CartContext';
import { useLocation } from '../context/LocationContext';
import { CloseIcon, PlusIcon, MinusIcon, ClockIcon, ShieldCheckIcon } from './Icons';

export function CartDrawer() {
  const { cart, isCartOpen, setIsCartOpen, updateQuantity, subtotal, totalItems, clearCart } = useCart();
  const { currentStore, currentPincode } = useLocation();

  if (!isCartOpen) return null;

  const deliveryFee = 0; // Free for BlinkMe 10-min launch
  const handlingFee = totalItems > 0 ? 2 : 0;
  const grandTotal = subtotal + deliveryFee + handlingFee;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col border-l border-slate-100 animate-in slide-in-from-right duration-200">
          {/* Drawer Header */}
          <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-white">
            <div className="flex items-center gap-2.5">
              <h3 className="text-lg font-black text-slate-900">My Cart</h3>
              <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                {totalItems} {totalItems === 1 ? 'item' : 'items'}
              </span>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Delivery Store Info Pill */}
          <div className="px-6 py-3 bg-emerald-50/70 border-b border-emerald-100/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ClockIcon className="w-4 h-4 text-emerald-700" />
              <span className="text-xs font-bold text-emerald-900">Delivery in 10 mins</span>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700">
              {currentStore.name} ({currentPincode})
            </span>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <span className="text-6xl mb-4">🛒</span>
                <h4 className="text-base font-extrabold text-slate-800">Your cart is empty</h4>
                <p className="text-xs text-slate-500 max-w-[220px] mt-1">
                  Add fresh milk, aaloo, onions, or chai from your local dark store.
                </p>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="mt-6 px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              cart.map(({ product, quantity }) => {
                const id = product.id || product.productId || '';
                return (
                  <div
                    key={id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-slate-50/80 border border-slate-100"
                  >
                    <div className="flex-1 min-w-0">
                      <h5 className="text-xs font-bold text-slate-800 truncate">{product.title}</h5>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {product.pack_size || 'Standard'} • ₹{Number(product.price).toFixed(0)}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-black text-slate-900">
                        ₹{(product.price * quantity).toFixed(0)}
                      </span>

                      {/* Stepper */}
                      <div className="flex items-center gap-1.5 bg-emerald-700 text-white rounded-xl px-2 py-1">
                        <button
                          onClick={() => updateQuantity(id, quantity - 1)}
                          className="w-4 h-4 flex items-center justify-center hover:opacity-80"
                        >
                          <MinusIcon className="w-3 h-3 text-white" />
                        </button>
                        <span className="text-xs font-black min-w-3 text-center">{quantity}</span>
                        <button
                          onClick={() => updateQuantity(id, quantity + 1)}
                          className="w-4 h-4 flex items-center justify-center hover:opacity-80"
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

          {/* Bill Summary & Checkout */}
          {cart.length > 0 && (
            <div className="p-6 bg-slate-50 border-t border-slate-200 space-y-4">
              <div className="space-y-2 text-xs font-semibold text-slate-600">
                <div className="flex justify-between">
                  <span>Item Total</span>
                  <span className="text-slate-900 font-bold">₹{subtotal.toFixed(0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="flex items-center gap-1">
                    Delivery partner fee
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.2 rounded">FREE</span>
                  </span>
                  <span className="text-emerald-700 font-bold">₹0</span>
                </div>
                <div className="flex justify-between">
                  <span>Handling charge</span>
                  <span className="text-slate-900 font-bold">₹{handlingFee}</span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-black text-slate-900">
                  <span>Grand Total</span>
                  <span className="text-base text-emerald-800">₹{grandTotal.toFixed(0)}</span>
                </div>
              </div>

              {/* Safety & Delivery Promise */}
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200/80 text-[11px] font-medium text-slate-600">
                <ShieldCheckIcon className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Zero-touch delivery from your nearest dark store</span>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <button
                  onClick={clearCart}
                  className="px-4 py-3 rounded-2xl border border-slate-300 hover:bg-slate-100 text-slate-600 font-bold text-xs transition"
                >
                  Clear
                </button>
                <button
                  onClick={() => alert(`BlinkMe Demo Order of ₹${grandTotal.toFixed(0)} placed for 10-minute delivery to ${currentStore.name}!`)}
                  className="flex-1 py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-extrabold text-sm shadow-md transition flex items-center justify-between"
                >
                  <span>Proceed to Pay</span>
                  <span>₹{grandTotal.toFixed(0)} →</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

