'use client';

import React from 'react';
import { QUICK_COMMERCE_CATEGORIES } from '../lib/categories';
import { CategoryIllustration } from './CategoryIllustration';

interface CategoryPillsProps {
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

export function CategoryPills({ selectedCategory, onSelectCategory }: CategoryPillsProps) {
  return (
    <nav aria-label="Grocery categories" className="w-full overflow-x-auto no-scrollbar py-1.5">
      <div className="flex items-center gap-2 min-w-max px-0.5">
        {QUICK_COMMERCE_CATEGORIES.map(cat => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectCategory(cat.id)}
              className={`flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-2xl text-xs font-bold transition-all duration-150 active:scale-95 whitespace-nowrap border cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                isSelected
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <CategoryIllustration category={cat.name} className="w-6 h-6 shrink-0" />
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
