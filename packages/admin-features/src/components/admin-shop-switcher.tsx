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
        <label className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="sr-only">Active shop</span>
          <select
            aria-label="Active shop"
            value={activeShopId ?? ''}
            onChange={(e) => setActiveShopId(e.target.value || null)}
            className="min-h-[38px] max-w-[160px] sm:max-w-[220px] rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <span className="hidden md:inline-flex max-w-[180px] truncate rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
          {activeShop?.name}
        </span>
      )}
      <a
        href={buildStorefrontHref(storefrontPath)}
        className="hidden sm:inline-flex min-h-[36px] items-center rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
      >
        Storefront &rarr;
      </a>
    </div>
  );
}
