'use client';

import React from 'react';
import {
  formatCurrencyFromPaise,
  formatDateDisplay,
  type GuestQuotationDetail,
} from '@palnadu/contracts';

export function formatQuotationStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

export function QuotationRowActions({
  quotation: q,
  pdfUrl,
  isSharing,
  onSelect,
  onShare,
}: {
  quotation: GuestQuotationDetail;
  pdfUrl: string;
  isSharing: boolean;
  onSelect: () => void;
  onShare: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={onSelect}
        className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-surface-card px-3 text-xs font-semibold text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
      >
        Open
      </button>
      {q.issuedDocument && (
        <>
          <a
            href={pdfUrl}
            download={`Quotation-${q.referenceNumber}.pdf`}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-3 text-xs font-semibold text-white hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
          >
            Download PDF
          </a>
          <button
            type="button"
            disabled={isSharing}
            onClick={onShare}
            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-surface-card px-3 text-xs font-semibold text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus disabled:opacity-50"
          >
            {isSharing ? 'Sharing...' : 'Share'}
          </button>
        </>
      )}
    </div>
  );
}

export function GuestQuotationsDesktopTable({
  quotations,
  sharingId,
  getPdfUrl,
  onSelect,
  onShare,
}: {
  quotations: readonly GuestQuotationDetail[];
  sharingId: string | null;
  getPdfUrl: (id: string) => string;
  onSelect: (q: GuestQuotationDetail) => void;
  onShare: (q: GuestQuotationDetail) => void;
}) {
  return (
    <div className="hidden overflow-x-auto border-b border-line md:block">
      <table className="w-full text-left text-sm text-ink">
        <thead className="border-b border-line text-xs font-semibold text-ink-muted">
          <tr>
            <th scope="col" className="py-2.5 pr-4">
              Reference
            </th>
            <th scope="col" className="px-4 py-2.5">
              Date
            </th>
            <th scope="col" className="px-4 py-2.5">
              Items
            </th>
            <th scope="col" className="px-4 py-2.5">
              Status
            </th>
            <th scope="col" className="px-4 py-2.5">
              Total
            </th>
            <th scope="col" className="py-2.5 pl-4 text-right">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {quotations.map((q) => (
            <tr key={q.id} className="hover:bg-surface-card/70">
              <td className="py-2.5 pr-4">
                <button
                  type="button"
                  onClick={() => onSelect(q)}
                  className="min-h-[44px] font-mono text-sm font-semibold text-accent hover:underline"
                >
                  {q.referenceNumber}
                </button>
              </td>
              <td className="px-4 py-2.5 text-xs text-ink-muted">
                {formatDateDisplay(q.createdAt)}
              </td>
              <td className="px-4 py-2.5">{q.requestedItems.length}</td>
              <td className="px-4 py-2.5 text-xs font-semibold text-ink">
                {formatQuotationStatus(q.status)}
              </td>
              <td className="px-4 py-2.5 font-mono text-xs font-semibold text-ink">
                {q.issuedDocument
                  ? formatCurrencyFromPaise(q.issuedDocument.grandTotalPaise, {
                      maximumFractionDigits: 2,
                    })
                  : '—'}
              </td>
              <td className="py-2.5 pl-4 text-right">
                <div className="inline-flex justify-end">
                  <QuotationRowActions
                    quotation={q}
                    pdfUrl={getPdfUrl(q.id)}
                    isSharing={sharingId === q.id}
                    onSelect={() => onSelect(q)}
                    onShare={() => onShare(q)}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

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
