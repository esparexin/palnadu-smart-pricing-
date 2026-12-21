'use client';

import React from 'react';
import Link from 'next/link';
import { formatInrFromPaise, type AdminProductListItem } from '@palnadu/contracts';

function statusBadgeClass(status: AdminProductListItem['status']): string {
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
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <Link
            href={`/admin/products/${p.id}`}
            className="block text-left font-semibold text-sm text-slate-900 hover:text-emerald-700 focus:outline-none focus-visible:underline break-words"
          >
            {p.name}
          </Link>
          <div className="mt-0.5 font-mono text-xs text-slate-500 break-words">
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
          className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 font-medium text-xs capitalize ${statusBadgeClass(p.status)}`}
        >
          {p.status}
        </span>
      </div>
      <div className="flex items-center justify-between text-xs border-t border-slate-100 pt-2.5">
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

export function ProductTableRow({
  product: p,
  brandName,
  onOpen,
  onDelete,
}: {
  product: AdminProductListItem;
  brandName?: string;
  onOpen: (id: string) => void;
  onDelete: (product: AdminProductListItem) => void;
}) {
  return (
    <tr onClick={() => onOpen(p.id)} className="hover:bg-slate-50/80 cursor-pointer transition">
      <td className="px-6 py-4">
        <Link
          href={`/admin/products/${p.id}`}
          onClick={(e) => e.stopPropagation()}
          className="text-left font-semibold text-slate-900 hover:text-emerald-700 transition focus:outline-none focus-visible:underline break-words"
        >
          {p.name}
        </Link>
        <div className="font-mono text-xs text-ink-muted break-all">
          {p.model ? `Model: ${p.model} | ` : ''}
          {p.mpn ? `MPN: ${p.mpn} | ` : ''}
          slug: {p.slug}
        </div>
        {(p.specReviewRequired || (p.productRole && p.productRole !== 'main_product')) && (
          <div className="mt-1 flex flex-wrap gap-1">
            {p.productRole && p.productRole !== 'main_product' && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium capitalize text-slate-700">
                {p.productRole.replaceAll('_', ' ')}
              </span>
            )}
            {p.specReviewRequired && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                Spec Review
              </span>
            )}
          </div>
        )}
      </td>
      <td className="px-6 py-4 text-xs text-slate-600">
        {brandName ? (
          <span className="font-medium text-slate-800">{brandName}</span>
        ) : (
          <span className="text-ink-muted italic">—</span>
        )}
      </td>
      <td className="px-6 py-4">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-medium text-xs capitalize ${statusBadgeClass(p.status)}`}
        >
          {p.status}
        </span>
      </td>
      <td className="px-6 py-4 font-mono text-xs">
        <div className="font-semibold text-slate-900">{formatInrFromPaise(p.offerPricePaise)}</div>
        {p.mrpPaise > 0 && (
          <div className="text-[11px] text-ink-muted line-through">
            MRP {formatInrFromPaise(p.mrpPaise)}
          </div>
        )}
      </td>
      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="inline-flex items-center gap-2">
          <Link
            href={`/admin/products/new?duplicateFrom=${p.id}`}
            className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Duplicate
          </Link>
          <Link
            href={`/admin/products/${p.id}`}
            className="touch-target rounded px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={() => onDelete(p)}
            className="touch-target rounded px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}
