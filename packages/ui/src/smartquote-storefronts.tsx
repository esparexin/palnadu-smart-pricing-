import React from 'react';
import type { PublicShopSummary } from '@palnadu/contracts';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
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
    <SmartQuotePageShell>
      <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <header className="space-y-2 border-b border-slate-200 pb-6">
          <p className="font-semibold text-xs text-emerald-700 uppercase tracking-wider">
            {SMARTQUOTE_BRAND.fullTitle}
          </p>
          <h1 className="font-bold text-3xl text-slate-900 tracking-tight">
            Active Business Storefronts
          </h1>
          <p className="text-base text-slate-600">
            Browse live, tenant-isolated business catalogues powered by SmartQuote and request
            custom quotations directly from each shop.
          </p>
        </header>

        {unavailable ? (
          <div
            role="status"
            className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900"
          >
            Live storefront directory is temporarily unavailable. If you have a direct storefront
            link (such as <span className="font-mono">/s/your-shop</span>), you can open it
            directly.
          </div>
        ) : shops.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <h2 className="font-semibold text-lg text-slate-900">No published storefronts yet</h2>
            <p className="mt-2 text-sm text-slate-600">
              Be the first business to launch a digital catalogue and quotation storefront.
            </p>
            <a
              href="/register"
              className="touch-target mt-5 inline-flex rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-sm text-white hover:bg-emerald-800"
            >
              Register Your Shop
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((shop) => (
              <article
                key={shop.slug}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-emerald-300"
              >
                <div>
                  <span className="inline-flex rounded-md bg-emerald-50 px-2.5 py-1 font-mono text-xs font-medium text-emerald-800">
                    /s/{shop.slug}
                  </span>
                  <h2 className="mt-3 font-bold text-lg text-slate-900">{shop.name}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Updated {new Date(shop.updatedAt).toLocaleDateString('en-IN')}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <a
                    href={`${base}/s/${shop.slug}`}
                    className="touch-target inline-flex items-center gap-1.5 font-semibold text-sm text-emerald-700 hover:text-emerald-800"
                  >
                    <span>Browse Catalogue &amp; Request Quote</span>
                    <span aria-hidden="true">&rarr;</span>
                  </a>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </SmartQuotePageShell>
  );
}
