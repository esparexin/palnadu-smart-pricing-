'use client';

import React from 'react';
import { formatCustomerAddress, type GuestQuotationDetail } from '@palnadu/contracts';
import type { PdfShareOutcome } from '@palnadu/ui/pdf-share';
import { QuotationDocument, QuotationDocumentActions } from '@palnadu/ui/quotation-document';
import { GuestRequestedItemsList } from './guest-quotation-detail-parts';

export function ShareHeaderButton({ sharing, onShare }: { sharing: boolean; onShare: () => void }) {
  return (
    <button
      type="button"
      disabled={sharing}
      onClick={onShare}
      className="touch-target inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-line-strong bg-surface-card px-3 text-xs font-semibold text-ink hover:bg-surface disabled:opacity-50"
    >
      <svg
        className="h-4 w-4"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
        />
      </svg>
      <span>{sharing ? 'Sharing...' : 'Share'}</span>
    </button>
  );
}

export function QuotationModalFooter({
  quotation,
  pdfUrl,
  onClose,
}: {
  quotation: GuestQuotationDetail;
  pdfUrl?: string;
  onClose: () => void;
}) {
  return (
    <div className="mx-auto max-w-4xl">
      {quotation.issuedDocument ? (
        <QuotationDocumentActions
          referenceNumber={quotation.referenceNumber}
          pdfDownloadUrl={pdfUrl}
          onClose={onClose}
        />
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="touch-target inline-flex h-11 min-h-[44px] w-full items-center justify-center rounded-lg border border-line-strong bg-surface-card px-4 text-sm font-semibold text-ink hover:bg-surface sm:w-auto"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}

export function GuestQuotationBody({
  quotation,
  pdfUrl,
  onShareResult,
}: {
  quotation: GuestQuotationDetail;
  pdfUrl?: string;
  onShareResult?: (outcome: PdfShareOutcome | 'error', errorMessage?: string) => void;
}) {
  if (quotation.issuedDocument) {
    return (
      <QuotationDocument
        quotation={quotation.issuedDocument}
        companyProfile={null}
        pdfDownloadUrl={pdfUrl}
        hideToolbar
        onShareResult={onShareResult}
      />
    );
  }
  const siteAddress = formatCustomerAddress(quotation.customerAddress);
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-line bg-surface-card p-3 text-xs">
        <div className="font-semibold text-ink">Customer: {quotation.customerName}</div>
        {siteAddress && (
          <div className="mt-1 whitespace-pre-line text-ink-muted">
            <span className="font-medium text-ink">Site / Quotation Address:</span>
            {'\n'}
            {siteAddress}
          </div>
        )}
      </div>
      <GuestRequestedItemsList items={quotation.requestedItems} />
    </div>
  );
}
