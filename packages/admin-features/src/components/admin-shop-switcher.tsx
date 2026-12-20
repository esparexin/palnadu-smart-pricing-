'use client';

import React from 'react';
import { buildShopStorefrontPath } from '@palnadu/contracts';
import { useAuth } from '../context/auth-context';
import { buildStorefrontHref } from '../lib/quote-links';

export function AdminShopSwitcher() {
  const { shops, activeShop, activeShopId, setActiveShopId } = useAuth();
  if (shops.length === 0) return null;

  const storefrontPath = activeShop ? buildShopStorefrontPath(activeShop.slug) : '/storefronts';

  return (
    <div className="flex items-center gap-2">
      {shops.length > 1 ? (
        <label className="flex items-center gap-1.5 text-xs text-ink-muted">
          <span className="sr-only">Active shop</span>
          <select
            aria-label="Active shop"
            value={activeShopId ?? ''}
            onChange={(e) => setActiveShopId(e.target.value || null)}
            className="min-h-[44px] lg:min-h-[38px] max-w-[140px] sm:max-w-[220px] rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink focus:border-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
          >
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <span className="hidden md:inline-flex max-w-[180px] truncate rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink-muted">
          {activeShop?.name}
        </span>
      )}
      <a
        href={buildStorefrontHref(storefrontPath)}
        className="hidden sm:inline-flex min-h-[44px] lg:min-h-[36px] items-center rounded-md border border-accent/30 bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent hover:bg-accent/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
      >
        Storefront &rarr;
      </a>
    </div>
  );
}
