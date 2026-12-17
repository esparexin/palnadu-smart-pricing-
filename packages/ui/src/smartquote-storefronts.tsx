import React from 'react';
import type { PublicShopSummary } from '@palnadu/contracts';
import { SmartQuotePageShell } from './smartquote-shell';

export interface StorefrontsDirectoryProps {
  shops: PublicShopSummary[];
  unavailable?: boolean;
  storefrontBaseUrl?: string;
}

export function StorefrontsDirectory({
  shops,
  unavailable = false,
  storefrontBaseUrl = '',
}: StorefrontsDirectoryProps) {
  const base = storefrontBaseUrl.replace(/\/$/, '');

  return (
    <SmartQuotePageShell currentPath="/storefronts">
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="space-y-1 border-b border-slate-200 pb-4">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Live Storefronts
          </h1>
          <p className="text-sm text-slate-600">Browse active shops and request quotes directly.</p>
        </header>

        {unavailable ? (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            Storefront directory is temporarily unavailable. If you have a direct shop link (such as{' '}
            <span className="font-mono">/s/your-shop</span>), open it directly.
          </div>
        ) : shops.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <h2 className="text-base font-semibold text-slate-900">No storefronts yet</h2>
            <p className="mt-1 text-sm text-slate-600">
              Register your shop to publish your online catalogue.
            </p>
            <a
              href="/register"
              className="touch-target mt-4 inline-flex rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Register Your Shop
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-3">
            {shops.map((shop) => (
              <a
                key={shop.slug}
                href={`${base}/s/${shop.slug}`}
                className="sq-card sq-reveal flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm hover:border-emerald-400 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:p-4"
              >
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                    {shop.name}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-emerald-700">Browse catalogue</p>
                </div>
                <span aria-hidden="true" className="shrink-0 text-slate-400">
                  &rarr;
                </span>
              </a>
            ))}
          </div>
        )}
      </div>
    </SmartQuotePageShell>
  );
}
