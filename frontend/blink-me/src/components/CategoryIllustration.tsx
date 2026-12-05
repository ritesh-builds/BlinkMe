import React from 'react';

interface CategoryIllustrationProps {
  category?: string;
  className?: string;
}

/**
 * Clean original vector illustrations per Indian grocery category
 * Used consistently in CategoryPills and as graceful visual fallback when product images are absent.
 */
export function CategoryIllustration({ category = '', className = 'w-8 h-8' }: CategoryIllustrationProps) {
  const c = category.toLowerCase();

  if (c.includes('veg') || c.includes('fruit')) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#ECFDF5" />
        <path d="M13 24c0-5 4-9 9-9s8 4 8 9-3.5 8-8.5 8S13 29 13 24z" fill="#16A34A" fillOpacity="0.18" stroke="#15803D" strokeWidth="1.8" />
        <path d="M21 15c0-3 2-5 5-5-1 3-2 5-5 5z" fill="#16A34A" stroke="#15803D" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="15.5" cy="24" r="4.5" fill="#F59E0B" fillOpacity="0.25" stroke="#D97706" strokeWidth="1.6" />
      </svg>
    );
  }

  if (c.includes('dairy') || c.includes('milk') || c.includes('egg')) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#EFF6FF" />
        <path d="M15 11h10l1.5 4.5V29a2 2 0 01-2 2h-9a2 2 0 01-2-2V15.5L15 11z" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M13.5 16h13" stroke="#2563EB" strokeWidth="1.6" />
        <rect x="16.5" y="19.5" width="7" height="6" rx="1.5" fill="#DBEAFE" />
      </svg>
    );
  }

  if (c.includes('atta') || c.includes('rice') || c.includes('dal')) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#FEF3C7" />
        <path d="M13 15c0-1.5 3-3 7-3s7 1.5 7 3v12a3 3 0 01-3 3h-8a3 3 0 01-3-3V15z" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.8" />
        <path d="M20 17v8M17.5 19.5l2.5-2 2.5 2M17.5 23l2.5-2 2.5 2" stroke="#D97706" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (c.includes('snack') || c.includes('munch')) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#FFF7ED" />
        <rect x="13" y="11" width="14" height="18" rx="3" fill="#FDBA74" fillOpacity="0.35" stroke="#EA580C" strokeWidth="1.8" />
        <circle cx="20" cy="20" r="3.5" fill="#EA580C" fillOpacity="0.25" stroke="#EA580C" strokeWidth="1.5" />
      </svg>
    );
  }

  if (c.includes('drink') || c.includes('juice') || c.includes('beverage')) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#ECFEFF" />
        <path d="M15 14h10l-1.2 15a1.5 1.5 0 01-1.5 1.4h-4.6a1.5 1.5 0 01-1.5-1.4L15 14z" fill="#A5F3FC" fillOpacity="0.45" stroke="#0891B2" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M21 14l2.5-5H26" stroke="#0891B2" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (c.includes('tea') || c.includes('coffee') || c.includes('chai')) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#FEF2F2" />
        <path d="M12 18h12v7a5 5 0 01-5 5h-2a5 5 0 01-5-5v-7z" fill="#FDE68A" fillOpacity="0.5" stroke="#92400E" strokeWidth="1.8" />
        <path d="M24 19h2.5a2.5 2.5 0 010 5H24" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M16 14c0-1.5 1-2 1-3M20 14c0-1.5 1-2 1-3" stroke="#B45309" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (c.includes('bakery') || c.includes('biscuit') || c.includes('bread')) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#FFFBEB" />
        <path d="M12 20c0-4 3.5-7 8-7s8 3 8 7v7a2 2 0 01-2 2H14a2 2 0 01-2-2v-7z" fill="#FDE68A" fillOpacity="0.6" stroke="#B45309" strokeWidth="1.8" />
        <path d="M16 18h8" stroke="#D97706" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (c.includes('instant') || c.includes('frozen') || c.includes('packaged')) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#FEF9C3" />
        <path d="M11 21h18a8 8 0 01-16 0h-2z" fill="#FACC15" fillOpacity="0.35" stroke="#CA8A04" strokeWidth="1.8" />
        <path d="M14 17c1.5-1.5 3-1.5 4.5 0s3 1.5 4.5 0 3-1.5 4-0.5" stroke="#CA8A04" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (c.includes('clean') || c.includes('household') || c.includes('personal')) {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#F0FDF4" />
        <rect x="15" y="16" width="10" height="14" rx="2.5" fill="#BBF7D0" fillOpacity="0.55" stroke="#15803D" strokeWidth="1.8" />
        <path d="M18 16v-3h4v3M16 13h7" stroke="#15803D" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#F1F5F9" />
      <path d="M12 16l8-4 8 4v9l-8 4-8-4v-9z" fill="#E2E8F0" stroke="#475569" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 16l8 4 8-4M20 20v9" stroke="#475569" strokeWidth="1.6" />
    </svg>
  );
}
