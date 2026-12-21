'use client';

import React from 'react';
import { PUBLIC_SORT_OPTIONS, type PublicProductSort } from '@palnadu/contracts';

interface CatalogueSortControlProps {
  value: PublicProductSort;
  onChange: (next: PublicProductSort) => void;
  className?: string;
}

/**
 * Accessible server-backed product sort selector using strictly real quotation-safe
 * sort strategies (Name A-Z, Name Z-A, Newest First).
 */
export function CatalogueSortControl({ value, onChange, className }: CatalogueSortControlProps) {
  return (
    <div className={`inline-flex items-center ${className ?? ''}`}>
      <label className="sr-only" htmlFor="catalogue-sort">
        Sort products
      </label>
      <select
        id="catalogue-sort"
        aria-label="Sort products"
        value={value}
        onChange={(e) => onChange(e.target.value as PublicProductSort)}
        className="min-h-[44px] rounded-lg border border-line bg-surface-card px-2.5 text-xs font-semibold text-ink transition hover:border-line-strong focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus sm:text-sm lg:min-h-[40px]"
      >
        {PUBLIC_SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
