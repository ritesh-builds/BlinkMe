'use client';

import React from 'react';

export interface Category {
  id: string;
  name: string;
  icon: string;
  tagline: string;
}

export const QUICK_COMMERCE_CATEGORIES: Category[] = [
  { id: 'all', name: 'All Products', icon: '🛒', tagline: 'Full Catalog' },
  { id: 'vegetables_fruits', name: 'Vegetables & Fruits', icon: '🥔', tagline: 'Farm Fresh' },
  { id: 'dairy_breakfast', name: 'Dairy & Breakfast', icon: '🥛', tagline: 'Milk, Curd, Butter' },
  { id: 'munchies_snacks', name: 'Munchies & Snacks', icon: '🍿', tagline: 'Chips & Namkeen' },
  { id: 'cold_drinks', name: 'Cold Drinks & Juices', icon: '🥤', tagline: 'Chilled Soda' },
  { id: 'instant_frozen', name: 'Instant & Frozen', icon: '🍜', tagline: 'Maggi, Ready Meals' },
  { id: 'tea_coffee', name: 'Tea, Coffee & More', icon: '☕', tagline: 'Chai Patti & Beans' },
  { id: 'bakery_biscuits', name: 'Bakery & Biscuits', icon: '🍪', tagline: 'Breads & Cookies' },
  { id: 'atta_rice_dal', name: 'Atta, Rice & Dal', icon: '🌾', tagline: 'Kitchen Staples' },
  { id: 'cleaning_household', name: 'Cleaning & Household', icon: '🧼', tagline: 'Daily Essentials' }
];

interface CategoryPillsProps {
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

export function CategoryPills({ selectedCategory, onSelectCategory }: CategoryPillsProps) {
  return (
    <div className="w-full overflow-x-auto no-scrollbar py-2">
      <div className="flex items-center gap-2.5 min-w-max px-1">
        {QUICK_COMMERCE_CATEGORIES.map(cat => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold transition whitespace-nowrap border ${
                isSelected
                  ? 'bg-emerald-700 text-white border-emerald-700 shadow-sm shadow-emerald-700/25'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300'
              }`}
            >
              <span className="text-base">{cat.icon}</span>
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

