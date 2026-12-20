'use client';

import React from 'react';
import Link from 'next/link';

export function StorefrontHeaderActions({
  catalogue,
  basketPath,
  isBasket,
  isMounted,
  itemCount,
  menuOpen,
  href,
  onSearch,
  onOpenMenu,
}: {
  catalogue: boolean;
  basketPath: string;
  isBasket: boolean;
  isMounted: boolean;
  itemCount: number;
  menuOpen: boolean;
  href: (subPath: string) => string;
  onSearch: () => void;
  onOpenMenu: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      {!catalogue && (
        <button
          type="button"
          onClick={onSearch}
          aria-label="Search products"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 md:hidden"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </button>
      )}

      <Link
        href={href('/quotations#guest-profile')}
        className="hidden min-h-[44px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-blue-400 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 sm:inline-flex sm:text-sm"
      >
        <svg
          className="h-4 w-4 text-slate-500"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
          />
        </svg>
        <span>Profile (Guest)</span>
      </Link>

      <Link
        href={basketPath}
        aria-label="Quote Cart"
        aria-current={isBasket ? 'page' : undefined}
        className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
          isBasket
            ? 'border-accent bg-accent-soft text-accent'
            : 'border-line bg-surface text-ink hover:border-accent hover:bg-accent-soft'
        }`}
      >
        <svg
          className="h-4 w-4 shrink-0 text-ink-muted"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
          />
        </svg>
        <span className="whitespace-nowrap">
          <span className="hidden min-[400px]:inline">Quote </span>Cart
        </span>
        {isMounted && itemCount > 0 && (
          <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-white">
            {itemCount}
          </span>
        )}
      </Link>

      <button
        type="button"
        onClick={onOpenMenu}
        aria-expanded={menuOpen}
        aria-label="Open navigation menu"
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 md:hidden"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6h16M4 12h16M4 18h16"
          />
        </svg>
      </button>
    </div>
  );
}
