'use client';

import React from 'react';
import Link from 'next/link';
import { formatInrFromPaise, type AdminProductListItem } from '@palnadu/contracts';
import { ProductMobileCard, productStatusBadgeClass } from './product-mobile-card';

export { ProductMobileCard };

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
    <tr onClick={() => onOpen(p.id)} className="cursor-pointer transition hover:bg-slate-50/80">
      <td className="px-6 py-4">
        <Link
          href={`/admin/products/${p.id}`}
          onClick={(e) => e.stopPropagation()}
          className="break-words text-left font-semibold text-slate-900 transition hover:text-emerald-700 focus:outline-none focus-visible:underline"
        >
          {p.name}
        </Link>
        <div className="break-all font-mono text-xs text-ink-muted">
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
          <span className="italic text-ink-muted">—</span>
        )}
      </td>
      <td className="px-6 py-4">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${productStatusBadgeClass(p.status)}`}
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
