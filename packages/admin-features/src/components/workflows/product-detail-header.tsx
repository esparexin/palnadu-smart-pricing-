'use client';

import React from 'react';
import Link from 'next/link';
import { buildShopProductPath, type AdminProductDetailResponse } from '@palnadu/contracts';
import { useNotification } from '@palnadu/ui/notification-context';
import { copyPublicQuoteLink } from '../../lib/quote-links';

export function ProductDetailHeader({
  product,
  shopSlug,
  onClose,
  onDuplicate,
}: {
  product: AdminProductDetailResponse;
  shopSlug?: string | null;
  onClose?: () => void;
  onDuplicate?: (product: AdminProductDetailResponse) => void;
}) {
  const { notify } = useNotification();
  const quoteLinkPath = buildShopProductPath(shopSlug, product.slug);
  const btnCls =
    'touch-target inline-flex items-center justify-center min-h-[44px] lg:min-h-[36px] w-full sm:w-auto rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-xs text-slate-700 hover:bg-slate-50 shrink-0';

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 text-xs text-slate-500 overflow-x-auto whitespace-nowrap">
          {!onClose && (
            <>
              <Link href="/admin/products" className="hover:text-slate-800 shrink-0">
                Products
              </Link>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span className="font-mono text-slate-700 break-all">{product.slug}</span>
        </div>
        <h1 className="mt-1 font-bold text-2xl text-slate-900 tracking-tight break-words">
          {product.name}
        </h1>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
        {onDuplicate ? (
          <button type="button" onClick={() => onDuplicate(product)} className={btnCls}>
            Duplicate
          </button>
        ) : (
          <Link href={`/admin/products/new?duplicateFrom=${product.id}`} className={btnCls}>
            Duplicate
          </Link>
        )}
        {product.status === 'published' && (
          <button
            type="button"
            onClick={() => void copyPublicQuoteLink(quoteLinkPath, notify, 'Get Quote link')}
            className="touch-target inline-flex items-center justify-center min-h-[44px] lg:min-h-[36px] w-full sm:w-auto rounded-md border border-emerald-600 bg-white px-3 py-1.5 font-medium text-xs text-emerald-700 hover:bg-emerald-50 shrink-0"
          >
            Copy Quote Link
          </button>
        )}
        {!onClose && (
          <Link href="/admin/products" className={btnCls}>
            &larr; Back to Products
          </Link>
        )}
      </div>
    </div>
  );
}
