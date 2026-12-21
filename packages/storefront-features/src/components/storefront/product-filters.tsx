import React from 'react';
import { ActiveFiltersBar } from './active-filters-bar';

export { ActiveFiltersBar };

export function CatalogueFilterTrigger({
  activeCount,
  open,
  onOpen,
  label = 'Filter',
}: {
  activeCount: number;
  open: boolean;
  onOpen: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={activeCount > 0 ? `Filter products (${activeCount} active)` : 'Filter products'}
      onClick={onOpen}
      className={`sq-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[40px] ${
        activeCount > 0
          ? 'border-accent bg-accent-soft text-accent'
          : 'border-line bg-surface-card text-ink hover:border-line-strong'
      }`}
    >
      <svg
        className="h-4 w-4 shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
        />
      </svg>
      <span className="max-[359px]:sr-only">{label}</span>
      {activeCount > 0 && (
        <span className="sq-tabular inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
          {activeCount}
        </span>
      )}
    </button>
  );
}
