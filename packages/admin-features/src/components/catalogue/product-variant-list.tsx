'use client';

import React from 'react';
import { formatInrFromPaise, type VariantResponse } from '@palnadu/contracts';
import { formatVariantOptions } from './variant-option-fields';

export function ProductVariantList({
  variants,
  isAdding,
  onRequestDelete,
}: {
  variants: VariantResponse[];
  isAdding: boolean;
  onRequestDelete: (id: string) => void;
}) {
  if (variants.length === 0 && !isAdding) {
    return (
      <p className="text-xs italic text-ink-muted">No variants created for this product yet.</p>
    );
  }
  return (
    <div className="divide-y divide-slate-100">
      {variants.map((v) => {
        const optsText = formatVariantOptions(v.options);
        return (
          <div key={v.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
            <div className="min-w-0 flex-1 break-words">
              <span className="font-semibold text-slate-800">{v.sku || 'No SKU'}</span>
              {v.model && <span className="ml-2 font-mono text-slate-500">({v.model})</span>}
              {optsText && <span className="ml-2 text-slate-600">· {optsText}</span>}
              {v.offerPricePaise && (
                <span className="ml-2 font-mono font-semibold text-emerald-700">
                  {formatInrFromPaise(v.offerPricePaise)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onRequestDelete(v.id)}
              className="touch-target shrink-0 px-2 py-1 font-medium text-red-600 hover:text-red-800"
            >
              Delete
            </button>
          </div>
        );
      })}
    </div>
  );
}
