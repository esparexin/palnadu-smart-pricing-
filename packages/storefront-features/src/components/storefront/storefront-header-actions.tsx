'use client';

import React from 'react';
import Link from 'next/link';
import { StorefrontAccountMenu } from './storefront-account-menu';

export function StorefrontHeaderActions({
  basketPath,
  isBasket,
  isProfile,
  isMounted,
  itemCount,
  menuOpen,
  href,
  onOpenMenu,
}: {
  basketPath: string;
  isBasket: boolean;
  isProfile?: boolean;
  isMounted: boolean;
  itemCount: number;
  menuOpen: boolean;
  href: (subPath: string) => string;
  onOpenMenu: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
      <StorefrontAccountMenu isProfile={isProfile} href={href} onOpenShopMenu={onOpenMenu} />

      <Link
        href={basketPath}
        aria-label={isMounted && itemCount > 0 ? `Quote Cart (${itemCount} items)` : 'Quote Cart'}
        aria-current={isBasket ? 'page' : undefined}
        className={`sq-press hidden min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus md:inline-flex lg:min-h-[40px] ${
          isBasket
            ? 'bg-accent-soft font-semibold text-accent'
            : 'font-medium text-ink hover:bg-surface hover:text-accent'
        }`}
      >
        <span className="relative inline-flex shrink-0">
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
              strokeWidth={1.85}
              d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z"
            />
          </svg>
        </span>
        <span className="whitespace-nowrap">Quote Cart</span>
        {isMounted && itemCount > 0 && (
          <span className="sq-tabular inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-white">
            {itemCount}
          </span>
        )}
      </Link>

      <button
        type="button"
        onClick={onOpenMenu}
        aria-expanded={menuOpen}
        aria-label="Open shop menu"
        className="touch-target rounded-lg border border-line bg-surface-card text-ink hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus md:hidden"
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
