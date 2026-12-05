'use client';

import React, { useState } from 'react';
import { Product } from '../lib/types';
import { useCart } from '../context/CartContext';
import { useLocation } from '../context/LocationContext';
import { sendAnalyticsEvent } from '../lib/api';
import { PlusIcon, MinusIcon, ClockIcon } from './Icons';
import { CategoryIllustration } from './CategoryIllustration';

interface ProductCardProps {
  product: Product;
  etaLabel?: string;
}

export function ProductCard({ product, etaLabel = 'Est. 10 mins' }: ProductCardProps) {
  const { cart, addToCart, updateQuantity } = useCart();
  const { currentStore } = useLocation();
  const [imgFailed, setImgFailed] = useState(false);

  const id = product.id || product.productId || '';
  const cartItem = cart.find(item => (item.product.id || item.product.productId) === id);
  const quantity = cartItem ? cartItem.quantity : 0;

  const handleCardInspect = () => {
    if (!id) return;
    sendAnalyticsEvent({
      type: 'click',
      productId: id,
      storeId: currentStore.storeId,
      city: currentStore.city
    });
  };

  return (
    <article className="group relative flex flex-col justify-between bg-white rounded-2xl p-3 border border-slate-200/80 hover:border-emerald-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-200/60 transition-all duration-200 ease-out">
      {/* Top Media & ETA Pill */}
      <button
        type="button"
        onClick={handleCardInspect}
        aria-label={`View ${product.title}`}
        className="relative aspect-square w-full rounded-xl bg-slate-50 flex items-center justify-center p-3 overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-emerald-600 cursor-pointer"
      >
        <div className="absolute top-2 left-2 z-10 flex items-center gap-1 bg-white/95 px-2 py-0.5 rounded-md border border-slate-200/70 transition-transform duration-200 group-hover:scale-105">
          <ClockIcon className="w-3 h-3 text-emerald-600" />
          <span className="text-[10px] font-bold text-slate-700 tracking-tight uppercase">
            {etaLabel}
          </span>
        </div>

        {product.image && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.image}
            alt={product.title}
            onError={() => setImgFailed(true)}
            className="w-full h-full object-contain group-hover:scale-105 transition duration-200"
            loading="lazy"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-center p-2 w-full">
            <CategoryIllustration
              category={product.category}
              className="w-14 h-14 group-hover:scale-105 transition duration-150"
            />
            <span className="text-[10px] font-bold text-slate-500 mt-2 line-clamp-1 uppercase tracking-wider">
              {product.brand || product.category}
            </span>
          </div>
        )}
      </button>

      {/* Product Information */}
      <div className="mt-2.5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-500 mb-0.5">
            <span className="truncate">{product.brand || 'BlinkMe'}</span>
            {product.pack_size && (
              <span className="text-slate-600 font-bold shrink-0">{product.pack_size}</span>
            )}
          </div>

          <h3
            className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-snug min-h-[2.4em]"
            title={product.title}
          >
            {product.title}
          </h3>
        </div>

        {/* Price & Cart Controls */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex flex-col">
            <span className="text-sm sm:text-base font-extrabold text-slate-900 leading-none">
              ₹{Number(product.price).toFixed(0)}
            </span>
            {product.originalPrice && product.originalPrice > product.price && (
              <span className="text-[10px] font-semibold text-slate-400 line-through mt-0.5">
                ₹{product.originalPrice}
              </span>
            )}
          </div>

          {quantity === 0 ? (
            <button
              type="button"
              onClick={() =>
                addToCart(product, { storeId: currentStore.storeId, city: currentStore.city })
              }
              aria-label={`Add ${product.title} to cart`}
              className="px-3.5 py-1.5 rounded-xl border border-emerald-600 bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-700 font-extrabold text-xs transition-all duration-150 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              ADD
            </button>
          ) : (
            <div
              className="blink-pop flex items-center gap-1.5 bg-emerald-700 text-white rounded-xl px-2 py-1 shadow-xs"
              role="group"
              aria-label={`Quantity controls for ${product.title}`}
            >
              <button
                type="button"
                onClick={() => updateQuantity(id, quantity - 1)}
                className="w-5 h-5 flex items-center justify-center hover:bg-emerald-800 rounded-md transition active:scale-90 cursor-pointer"
                aria-label={`Decrease ${product.title} quantity`}
              >
                <MinusIcon className="w-3.5 h-3.5 text-white" />
              </button>
              <span key={quantity} className="blink-pop text-xs font-black min-w-4 text-center" aria-live="polite">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => updateQuantity(id, quantity + 1)}
                className="w-5 h-5 flex items-center justify-center hover:bg-emerald-800 rounded-md transition active:scale-90 cursor-pointer"
                aria-label={`Increase ${product.title} quantity`}
              >
                <PlusIcon className="w-3.5 h-3.5 text-white" />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
