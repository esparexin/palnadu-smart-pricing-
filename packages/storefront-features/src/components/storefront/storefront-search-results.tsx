'use client';

import React from 'react';
import type { PublicProductDto } from '@palnadu/contracts';
import { ProductCard } from './product-card';
import { UnlistedItemForm } from './unlisted-item-form';

export function StorefrontSearchResults({
  trimmed,
  loading,
  error,
  items,
  total,
  onRetry,
  onProductLinkClick,
}: {
  trimmed: string;
  loading: boolean;
  error: string | null;
  items: PublicProductDto[];
  total: number;
  onRetry: () => void;
  onProductLinkClick: () => void;
}) {
  if (!trimmed) return null;

  return (
    <div className="space-y-3 p-3 sm:p-4">
      {loading ? (
        <div
          role="status"
          className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 md:grid-cols-3"
        >
          <div className="h-44 animate-pulse rounded-xl bg-surface-card" />
          <div className="h-44 animate-pulse rounded-xl bg-surface-card" />
          <span className="sr-only">Searching products...</span>
        </div>
      ) : error ? (
        <div className="space-y-2 py-6 text-center text-xs">
          <p className="text-danger">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-line bg-surface-card px-4 font-semibold text-ink hover:bg-surface"
          >
            Try Again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <p className="text-sm font-semibold text-ink">No matching products found</p>
          <UnlistedItemForm variant="button" defaultName={trimmed} />
        </div>
      ) : (
        <div className="space-y-2.5">
          <p role="status" className="text-xs font-medium text-ink-muted">
            {total} {total === 1 ? 'product' : 'products'}
          </p>
          <div
            onClickCapture={(e) => {
              if ((e.target as HTMLElement).closest('a[href]')) onProductLinkClick();
            }}
            className="grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:gap-3 md:grid-cols-3"
          >
            {items.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
