'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import StorefrontPage from '../page';

function SearchPageContent() {
  const searchParams = useSearchParams();
  const q = searchParams.get('q') || '';
  return <StorefrontPage />;
}

export default function SearchRoute() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm font-bold text-slate-500">Loading search...</div>}>
      <SearchPageContent />
    </Suspense>
  );
}

