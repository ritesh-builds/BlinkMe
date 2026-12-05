'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { StorefrontView } from '../../components/StorefrontView';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  return <StorefrontView key={q} initialQuery={q} />;
}

export default function SearchRoute() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm font-bold text-slate-500">
          Loading BlinkMe search...
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}
