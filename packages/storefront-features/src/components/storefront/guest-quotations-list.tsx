'use client';

import React, { useState } from 'react';
import {
  formatCurrencyFromPaise,
  formatDateDisplay,
  type GuestQuotationDetail,
} from '@palnadu/contracts';
import {
  formatQuotationStatus,
  GuestQuotationsDesktopTable,
  QuotationRowActions,
} from './guest-quotation-parts';

export function GuestQuotationsList({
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
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <>
      <ul className="divide-y divide-line border-b border-line md:hidden">
        {quotations.map((q) => {
          const isExpanded = expandedId === q.id;
          const itemsLabel = `${q.requestedItems.length} ${q.requestedItems.length === 1 ? 'item' : 'items'}`;
          const meta = [
            q.revisionNumber > 0 ? `Rev #${q.revisionNumber}` : null,
            q.customerEmail || null,
          ]
            .filter(Boolean)
            .join(' · ');

          return (
            <li key={q.id}>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelect(q)}
                  className="min-w-0 flex-1 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-mono text-sm font-semibold text-accent">
                      {q.referenceNumber}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-ink">
                      {formatQuotationStatus(q.status)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink-muted">
                    <span>
                      {formatDateDisplay(q.createdAt)} · {itemsLabel}
                    </span>
                    {q.issuedDocument && (
                      <span className="font-mono font-semibold text-ink">
                        ·{' '}
                        {formatCurrencyFromPaise(q.issuedDocument.grandTotalPaise, {
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-label={`More actions for ${q.referenceNumber}`}
                  onClick={() => setExpandedId(isExpanded ? null : q.id)}
                  className="touch-target shrink-0 rounded-lg text-ink-muted hover:bg-surface-card hover:text-ink"
                >
                  <svg
                    className={`h-4 w-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>
              </div>

              {isExpanded && (
                <div className="space-y-2 pb-3 text-xs text-ink-muted">
                  {meta && <p>{meta}</p>}
                  <p className="truncate">
                    {q.requestedItems
                      .slice(0, 3)
                      .map((item) => `${item.productName} ×${item.quantity}`)
                      .join(', ')}
                    {q.requestedItems.length > 3 ? ` +${q.requestedItems.length - 3} more` : ''}
                  </p>
                  <QuotationRowActions
                    quotation={q}
                    pdfUrl={getPdfUrl(q.id)}
                    isSharing={sharingId === q.id}
                    onSelect={() => onSelect(q)}
                    onShare={() => onShare(q)}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <GuestQuotationsDesktopTable
        quotations={quotations}
        sharingId={sharingId}
        getPdfUrl={getPdfUrl}
        onSelect={onSelect}
        onShare={onShare}
      />
    </>
  );
}
