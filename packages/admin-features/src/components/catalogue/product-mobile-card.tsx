'use client';

import React from 'react';
import Link from 'next/link';
import { formatInrFromPaise, type AdminProductListItem } from '@palnadu/contracts';

export function productStatusBadgeClass(status: AdminProductListItem['status']): string {
  if (status === 'published') return 'bg-emerald-50 text-emerald-700';
  if (status === 'draft') return 'bg-slate-100 text-slate-700';
  return 'bg-amber-50 text-amber-800';
}

export function ProductMobileCard({
  product: p,
  brandName,
  onDelete,
}: {
  product: AdminProductListItem;
  brandName?: string;
  onDelete: (product: AdminProductListItem) => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <Link
            href={`/admin/products/${p.id}`}
            className="block break-words text-left text-sm font-semibold text-slate-900 hover:text-emerald-700 focus:outline-none focus-visible:underline"
          >
            {p.name}
          </Link>
          <div className="mt-0.5 break-words font-mono text-xs text-slate-500">
            {p.model ? `${p.model} · ` : ''}
            {p.mpn ? `MPN ${p.mpn} · ` : ''}
            {p.slug}
          </div>
          {p.specReviewRequired && (
            <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
              Spec Review
            </span>
          )}
        </div>
        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${productStatusBadgeClass(p.status)}`}
        >
          {p.status}
        </span>
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
        <span className="text-slate-600">{brandName ?? 'No brand'}</span>
        <span className="font-mono font-semibold text-slate-900">
          {formatInrFromPaise(p.offerPricePaise)}
        </span>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Link
          href={`/admin/products/new?duplicateFrom=${p.id}`}
          className="touch-target inline-flex items-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Duplicate
        </Link>
        <Link
          href={`/admin/products/${p.id}`}
          className="touch-target inline-flex items-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
        >
          Edit
        </Link>
        <button
          type="button"
          onClick={() => onDelete(p)}
          className="touch-target inline-flex items-center rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
