'use client';

import React from 'react';
import type { GuestQuotationDetail } from '@palnadu/contracts';

export function GuestQuotationEmailEditor({
  value,
  saving,
  onChange,
  onSubmit,
}: {
  value: string;
  saving: boolean;
  onChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2 pt-1 sm:flex-row sm:items-center">
      <label htmlFor="quote-email-fix" className="sr-only">
        Contact email (optional)
      </label>
      <input
        id="quote-email-fix"
        type="email"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="name@company.com"
        className="min-h-[44px] flex-1 rounded-lg border border-line-strong bg-surface-card px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
      />
      <button
        type="submit"
        disabled={saving}
        className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
      >
        {saving ? 'Saving...' : 'Save email'}
      </button>
    </form>
  );
}

export function GuestRequestedItemsList({
  items,
}: {
  items: GuestQuotationDetail['requestedItems'];
}) {
  return (
    <div className="divide-y divide-line border-t border-line">
      <div className="py-3">
        <h3 className="text-sm font-bold text-ink">Requested Items</h3>
        <p className="mt-0.5 text-xs text-ink-muted">
          Official pricing and PDF download will appear once issued.
        </p>
      </div>
      {items.map((item) => (
        <div key={item.id} className="flex items-start justify-between gap-3 py-3 text-sm">
          <div className="min-w-0">
            <div className="font-semibold text-ink">
              {item.productName}
              {item.itemType === 'unlisted' && (
                <span className="ml-1.5 text-xs font-medium text-amber-700">(Custom)</span>
              )}
            </div>
            {(item.variantModel || item.sku || item.requestedSpecs) && (
              <div className="mt-0.5 text-xs text-ink-muted">
                {[item.variantModel, item.sku, item.requestedSpecs].filter(Boolean).join(' · ')}
              </div>
            )}
          </div>
          <div className="shrink-0 text-right text-xs font-semibold text-ink">
            <div>
              {item.quantity} {item.unit}
            </div>
            {item.pricingStatus !== 'quoted' && (
              <div className="mt-0.5 font-medium text-amber-700">
                {item.pricingStatus === 'not_available' ? 'Not Available' : 'Price Awaited'}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
