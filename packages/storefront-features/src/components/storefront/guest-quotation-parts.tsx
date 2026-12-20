'use client';

import React from 'react';
import type { GuestQuotationDetail } from '@palnadu/contracts';

export function formatQuotationStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

export function QuotationRowActions({
  quotation: q,
  pdfUrl,
  isSharing,
  mobile = false,
  onSelect,
  onShare,
}: {
  quotation: GuestQuotationDetail;
  pdfUrl: string;
  isSharing: boolean;
  mobile?: boolean;
  onSelect: () => void;
  onShare: () => void;
}) {
  return (
    <>
      <button
        type="button"
        onClick={onSelect}
        className={`inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-surface-card px-3 text-xs font-semibold text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${mobile ? 'flex-1 py-2' : 'py-1.5'}`}
      >
        {q.issuedDocument ? 'View / Print' : 'Details'}
      </button>
      {q.issuedDocument && (
        <>
          <a
            href={pdfUrl}
            download={`Quotation-${q.referenceNumber}.pdf`}
            className={`inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-3 text-xs font-semibold text-white hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${mobile ? 'py-2' : 'py-1.5'}`}
          >
            PDF
          </a>
          <button
            type="button"
            disabled={isSharing}
            onClick={onShare}
            className={`inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-surface-card px-3 text-xs font-semibold text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus disabled:opacity-50 ${mobile ? 'py-2' : 'py-1.5'}`}
          >
            {isSharing ? 'Sharing...' : 'Share'}
          </button>
        </>
      )}
    </>
  );
}

export function GuestRequestedItemsList({
  items,
}: {
  items: GuestQuotationDetail['requestedItems'];
}) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div>
        <h3 className="text-base font-bold text-slate-900">Requested Items</h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Pricing and PDF download will appear here once issued.
        </p>
      </div>
      <ul className="divide-y divide-slate-100">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
            <div className="min-w-0">
              <div className="font-semibold text-slate-900">
                {item.productName}
                {item.itemType === 'unlisted' && (
                  <span className="ml-1.5 text-xs font-medium text-amber-700">(Unlisted)</span>
                )}
              </div>
              {(item.variantModel || item.sku || item.requestedSpecs) && (
                <div className="text-xs text-slate-500">
                  {[item.variantModel, item.sku, item.requestedSpecs].filter(Boolean).join(' · ')}
                </div>
              )}
            </div>
            <div className="shrink-0 text-right text-xs font-semibold text-slate-700">
              <div>
                {item.quantity} {item.unit}
              </div>
              {item.pricingStatus !== 'quoted' && (
                <div className="font-medium text-amber-700">
                  {item.pricingStatus === 'not_available' ? 'Not Available' : 'Price Awaited'}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
