'use client';

import React from 'react';
import { Product } from '../lib/types';
import { useCart } from '../context/CartContext';
import { PlusIcon, MinusIcon, ClockIcon } from './Icons';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { cart, addToCart, updateQuantity } = useCart();
  const id = product.id || product.productId || '';

  const cartItem = cart.find(item => (item.product.id || item.product.productId) === id);
  const quantity = cartItem ? cartItem.quantity : 0;

  // Grocery category fallback badge color
  const getBadgeEmoji = (cat?: string) => {
    if (!cat) return '🛒';
    const c = cat.toLowerCase();
    if (c.includes('veg') || c.includes('fruit')) return '🥔';
    if (c.includes('dairy') || c.includes('milk')) return '🥛';
    if (c.includes('snack') || c.includes('munch')) return '🍿';
    if (c.includes('drink') || c.includes('juice')) return '🥤';
    if (c.includes('tea') || c.includes('coffee')) return '☕';
    if (c.includes('bakery') || c.includes('bread')) return '🍞';
    return '📦';
  };

  return (
    <div className="group relative flex flex-col justify-between bg-white rounded-3xl p-3.5 border border-slate-100 hover:border-slate-200 hover:shadow-lg hover:shadow-slate-200/50 transition duration-150">
      {/* Top Media & 10-Min Badge */}
      <div className="relative aspect-square w-full rounded-2xl bg-slate-50 flex items-center justify-center p-3 overflow-hidden">
        {/* 10 MIN Delivery Tag */}
        <div className="absolute top-2 left-2 z-10 flex items-center gap-1 bg-white/95 backdrop-blur-xs px-2 py-0.5 rounded-lg shadow-xs border border-slate-100">
          <ClockIcon className="w-3 h-3 text-emerald-600" />
          <span className="text-[10px] font-black text-slate-800 tracking-tight uppercase">10 MINS</span>
        </div>

        {/* Product Visual */}
        {product.image ? (
          <img
            src={product.image}
            alt={product.title}
            className="w-full h-full object-contain group-hover:scale-105 transition duration-200"
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-center p-2">
            <span className="text-4xl sm:text-5xl group-hover:scale-110 transition duration-150">
              {getBadgeEmoji(product.category)}
            </span>
            <span className="text-[10px] font-bold text-slate-400 mt-2 line-clamp-1 uppercase tracking-wider">
              {product.brand || 'BlinkMe Fresh'}
            </span>
          </div>
        )}
      </div>

      {/* Product Information */}
      <div className="mt-3 flex-1 flex flex-col justify-between">
        <div>
          {/* Brand & Pack Size */}
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 mb-0.5">
            <span className="truncate">{product.brand || 'Fresh'}</span>
            <span className="text-slate-500 font-semibold">{product.pack_size || 'Standard'}</span>
          </div>

          {/* Product Title */}
          <h4
            className="text-xs sm:text-sm font-extrabold text-slate-800 line-clamp-2 leading-snug group-hover:text-emerald-700 transition"
            title={product.title}
          >
            {product.title}
          </h4>
        </div>

        {/* Pricing & Add To Cart Actions */}
        <div className="mt-3 pt-2.5 border-t border-slate-50 flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="text-sm sm:text-base font-black text-slate-900 leading-none">
              ₹{Number(product.price).toFixed(0)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[10px] font-bold text-slate-400 line-through mt-0.5">
                ₹{product.originalPrice}
              </span>
            )}
          </div>

          {/* Blinkit-Style Add Button / Stepper */}
          {quantity === 0 ? (
            <button
              onClick={() => addToCart(product)}
              className="px-4 py-1.5 rounded-xl border border-emerald-600 bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 font-extrabold text-xs shadow-xs transition active:scale-95"
            >
              ADD
            </button>
          ) : (
            <div className="flex items-center gap-2 bg-emerald-700 text-white rounded-xl px-2 py-1 shadow-xs animate-in zoom-in-95 duration-100">
              <button
                onClick={() => updateQuantity(id, quantity - 1)}
                className="w-5 h-5 flex items-center justify-center hover:bg-emerald-800 rounded-md transition"
                aria-label="Decrease quantity"
              >
                <MinusIcon className="w-3.5 h-3.5 text-white" />
              </button>
              <span className="text-xs font-black min-w-4 text-center">{quantity}</span>
              <button
                onClick={() => updateQuantity(id, quantity + 1)}
                className="w-5 h-5 flex items-center justify-center hover:bg-emerald-800 rounded-md transition"
                aria-label="Increase quantity"
              >
                <PlusIcon className="w-3.5 h-3.5 text-white" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

