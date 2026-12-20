'use client';

import React from 'react';
import Link from 'next/link';
import type { BasketItem } from '../../context/basket-context';
import { useShop } from '../../context/shop-context';
import { CatalogueImage } from './catalogue-image';

export interface BasketItemRowProps {
  item: BasketItem;
  onUpdateQuantity: (quantity: number) => void;
  onRemove: () => void;
}

export function BasketItemRow({ item, onUpdateQuantity, onRemove }: BasketItemRowProps) {
  const { href } = useShop();
  const isUnlisted = item.itemType === 'unlisted';
  const productUrl = href(`/products/${item.productSlug}`);

  const metaParts = [item.variantModel || item.model, item.sku, item.unit].filter(Boolean);

  const infoContent = (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
        {item.imageUrl ? (
          <CatalogueImage
            sizes="56px"
            src={item.imageUrl}
            alt={item.productName}
            className="h-full w-full object-contain p-1"
          />
        ) : (
          <svg
            className="h-6 w-6 text-slate-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-sm font-semibold text-slate-900">{item.productName}</span>
          {isUnlisted && (
            <span className="shrink-0 text-xs font-medium text-amber-700">(Unlisted)</span>
          )}
        </div>
        {metaParts.length > 0 && (
          <p className="mt-0.5 truncate text-xs text-slate-500">{metaParts.join(' · ')}</p>
        )}
        {item.requestedSpecs && (
          <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{item.requestedSpecs}</p>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-3 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
      {isUnlisted ? (
        infoContent
      ) : (
        <Link
          href={productUrl}
          className="flex min-w-0 flex-1 rounded-lg hover:text-blue-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          {infoContent}
        </Link>
      )}

      <div className="flex items-center justify-between gap-3 sm:justify-end">
        <div className="flex items-center rounded-lg border border-slate-300 bg-white">
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.quantity - 1)}
            aria-label={`Decrease quantity for ${item.productName}`}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-lg text-slate-600 hover:bg-slate-100"
          >
            -
          </button>
          <span className="w-9 text-center text-sm font-semibold text-slate-900 select-none">
            {item.quantity}
          </span>
          <button
            type="button"
            onClick={() => onUpdateQuantity(item.quantity + 1)}
            aria-label={`Increase quantity for ${item.productName}`}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-lg text-slate-600 hover:bg-slate-100"
          >
            +
          </button>
        </div>

        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${item.productName} from basket`}
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-ink-muted hover:bg-red-50 hover:text-red-600"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.75}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
