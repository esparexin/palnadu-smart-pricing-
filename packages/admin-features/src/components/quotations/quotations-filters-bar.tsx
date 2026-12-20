'use client';

import React from 'react';
import type { QuotationStatus } from '@palnadu/contracts';

const STATUS_FILTERS: { label: string; value: QuotationStatus | 'all' }[] = [
  { label: 'All Requests', value: 'all' },
  { label: 'Submitted', value: 'submitted' },
  { label: 'Draft', value: 'draft' },
  { label: 'Issued', value: 'issued' },
  { label: 'Delivered', value: 'delivered' },
  { label: 'Rejected', value: 'rejected' },
];

export function QuotationsFiltersBar({
  selectedStatus,
  searchQuery,
  onStatusChange,
  onSearchQueryChange,
  onSearchSubmit,
}: {
  selectedStatus: QuotationStatus | 'all';
  searchQuery: string;
  onStatusChange: (status: QuotationStatus | 'all') => void;
  onSearchQueryChange: (val: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap gap-1.5 overflow-x-auto pb-1">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => onStatusChange(filter.value)}
            className={`touch-target rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
              selectedStatus === filter.value
                ? 'bg-accent text-white shadow-sm'
                : 'bg-surface-card text-ink border border-line hover:bg-surface'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <form onSubmit={onSearchSubmit} className="flex gap-2 min-w-[280px]">
        <input
          type="text"
          aria-label="Search quotations by reference or customer"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          placeholder="Search reference or customer..."
          className="flex-1 rounded-lg border border-line bg-surface-card px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent-focus min-h-[44px]"
        />
        <button
          type="submit"
          className="touch-target inline-flex items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Search
        </button>
      </form>
    </div>
  );
}

export function QuotationsPaginationBar({
  page,
  total,
  totalPages,
  onPrev,
  onNext,
}: {
  page: number;
  total: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
      <span>
        Page {page + 1} of {Math.max(1, totalPages)} ({total} quotation requests)
      </span>
      {totalPages > 1 && (
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page === 0}
            onClick={onPrev}
            className="touch-target rounded border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={page + 1 >= totalPages}
            onClick={onNext}
            className="touch-target rounded border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
