'use client';

import React, { useRef, useState } from 'react';
import { useStorefrontSearch } from '../../context/search-context';
import { StorefrontSearchOverlay } from './storefront-search-overlay';

export interface StorefrontHeaderSearchProps {
  search?: string;
  setSearch?: (value: string) => void;
  submitSearch?: (explicitValue?: string) => void;
  clearSearch?: () => void;
  busy?: boolean;
  className?: string;
}

/**
 * Mobile header search trigger (`StorefrontHeader`) opening the full-screen `StorefrontSearchOverlay`
 * while restoring trigger focus and preserving direct clear control when active.
 */
export function StorefrontHeaderSearch(props: StorefrontHeaderSearchProps) {
  const ctx = useStorefrontSearch();
  const [overlayOpen, setOverlayOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const search = props.search !== undefined ? props.search : ctx.search;
  const setSearch = props.setSearch ?? ctx.setSearch;
  const submitSearch = props.submitSearch ?? ((value?: string) => ctx.submitSearch(value));
  const clearSearch =
    props.clearSearch ??
    (() => {
      if (props.setSearch) props.setSearch('');
      else ctx.clearSearch();
    });
  const busy = props.busy !== undefined ? props.busy : ctx.busy;

  return (
    <div role="search" className={props.className ?? 'w-full'}>
      <div className="relative flex items-center">
        <button
          ref={triggerRef}
          id="catalogue-search"
          type="button"
          aria-haspopup="dialog"
          aria-expanded={overlayOpen}
          onClick={() => setOverlayOpen(true)}
          className="flex min-h-[44px] w-full items-center gap-2 rounded-lg border border-line bg-surface pl-3 pr-10 text-left text-base text-ink transition hover:border-line-strong focus-visible:border-accent focus-visible:bg-surface-card focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-focus sm:text-sm lg:min-h-[40px]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4 shrink-0 text-ink-muted"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" />
          </svg>
          <span className={`min-w-0 truncate ${search ? 'text-ink' : 'text-ink-muted'}`}>
            {search || 'Search products...'}
          </span>
        </button>

        {search && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={clearSearch}
            className="absolute inset-y-0 right-0 inline-flex min-w-[44px] items-center justify-center text-lg text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
          >
            &times;
          </button>
        )}
        <span role="status" className="sr-only">
          {busy ? 'Searching catalogue…' : ''}
        </span>
      </div>

      {overlayOpen && (
        <StorefrontSearchOverlay
          open
          initialQuery={search}
          triggerRef={triggerRef}
          onClose={() => setOverlayOpen(false)}
          onApplySearch={(nextQuery) => {
            setSearch(nextQuery);
            submitSearch(nextQuery);
          }}
        />
      )}
    </div>
  );
}
