'use client';

import React from 'react';
import Link from 'next/link';
import { buildShopStorefrontPath, type ShopWithMembership } from '@palnadu/contracts';
import { useNotification } from '@palnadu/ui/notification-context';
import { copyPublicQuoteLink } from '../../lib/quote-links';

export function ActiveShopCard({ activeShop }: { activeShop: ShopWithMembership }) {
  const { notify } = useNotification();
  const storefrontPath = buildShopStorefrontPath(activeShop.slug);
  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-semibold text-xs text-emerald-800 uppercase tracking-wider">
            Active Shop Storefront
          </p>
          <h2 className="mt-0.5 truncate font-bold text-lg text-slate-900">
            {activeShop.tradingName || activeShop.name}
          </h2>
          <p className="mt-0.5 truncate font-mono text-xs text-slate-600">{storefrontPath}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copyPublicQuoteLink(storefrontPath, notify, 'Storefront link')}
            className="touch-target rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Copy Link
          </button>
          <a
            href={storefrontPath}
            className="touch-target rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Open Storefront
          </a>
          <Link
            href="/admin/onboarding"
            className="touch-target rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
          >
            Setup Checklist
          </Link>
          <Link
            href="/admin/settings"
            className="touch-target rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            Branding &amp; Terms
          </Link>
        </div>
      </div>
    </div>
  );
}

export function StorefrontReadinessCard({ activeShop }: { activeShop: ShopWithMembership }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-base text-slate-900">Storefront Readiness</h2>
          <p className="text-xs text-slate-500">
            Keep your public profile complete so buyers see accurate branding and contact details.
          </p>
        </div>
        <Link
          href="/admin/settings"
          className="touch-target shrink-0 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          Complete Shop Profile
        </Link>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3 text-xs">
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
          <span className="font-semibold text-slate-800">
            {activeShop.logoUrl ? '✓ Logo configured' : '○ Add shop logo'}
          </span>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
          <span className="font-semibold text-slate-800">
            {activeShop.registeredAddress && activeShop.contactPhone
              ? '✓ Contact & address set'
              : '○ Add address & phone'}
          </span>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
          <span className="font-semibold text-slate-800">
            {activeShop.quotationTerms ? '✓ Quote terms set' : '○ Add quotation terms'}
          </span>
        </div>
      </div>
    </div>
  );
}
