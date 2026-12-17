'use client';

import React from 'react';
import Link from 'next/link';
import { buildShopStorefrontPath, type ShopWithMembership } from '@palnadu/contracts';
import { useNotification } from '@palnadu/ui/notification-context';
import { buildStorefrontHref, copyPublicQuoteLink } from '../../lib/quote-links';

export function isStorefrontSetupComplete(activeShop: ShopWithMembership): boolean {
  return Boolean(
    activeShop.logoUrl &&
    activeShop.registeredAddress &&
    activeShop.contactPhone &&
    activeShop.quotationTerms,
  );
}

export function ActiveShopCard({ activeShop }: { activeShop: ShopWithMembership }) {
  const { notify } = useNotification();
  const storefrontPath = buildShopStorefrontPath(activeShop.slug);
  return (
    <div className="flex h-full flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
      <div className="min-w-0">
        <div className="truncate font-semibold text-base text-slate-900">
          {activeShop.tradingName || activeShop.name}
        </div>
        <div className="mt-0.5 truncate font-mono text-xs text-slate-600">{storefrontPath}</div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void copyPublicQuoteLink(storefrontPath, notify, 'Storefront link')}
          className="touch-target whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          Copy Link
        </button>
        <a
          href={buildStorefrontHref(storefrontPath)}
          className="touch-target whitespace-nowrap rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
        >
          Open Storefront
        </a>
        <Link
          href="/admin/settings"
          className="touch-target whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          Settings
        </Link>
      </div>
    </div>
  );
}

export function StorefrontReadinessCard({ activeShop }: { activeShop: ShopWithMembership }) {
  const missing: string[] = [];
  if (!activeShop.logoUrl) missing.push('Shop logo');
  if (!activeShop.registeredAddress || !activeShop.contactPhone) {
    missing.push('Address & phone');
  }
  if (!activeShop.quotationTerms) missing.push('Quotation terms');

  if (missing.length === 0) return null;

  return (
    <div className="flex h-full flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
      <div className="min-w-0 text-xs leading-relaxed text-slate-700">
        <span className="font-semibold text-slate-900">Setup incomplete:</span>{' '}
        <span>Add {missing.join(', ')} so buyers see complete shop details.</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href="/admin/onboarding"
          className="touch-target whitespace-nowrap rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Checklist
        </Link>
        <Link
          href="/admin/settings"
          className="touch-target whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Complete Profile
        </Link>
      </div>
    </div>
  );
}
