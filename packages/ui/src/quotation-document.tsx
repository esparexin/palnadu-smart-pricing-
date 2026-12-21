'use client';

import React, { useState } from 'react';
import type { AdminQuotationDetail, CompanyProfile } from '@palnadu/contracts';
import { shareOrDownloadPdf, type PdfShareOutcome } from './pdf-share';
import {
  QuotationBillTo,
  QuotationDocumentHeader,
  QuotationFooter,
  QuotationTotals,
} from './quotation-document-sections';
import { QuotationItemsTable } from './quotation-document-table';

export interface QuotationDocumentActionsProps {
  referenceNumber: string;
  pdfDownloadUrl?: string;
  sharing?: boolean;
  onSharePdf?: () => void;
  onClose?: () => void;
}

/** Compact single-row document actions for inline preview or fixed viewer footer. */
export function QuotationDocumentActions({
  referenceNumber,
  pdfDownloadUrl,
  sharing = false,
  onSharePdf,
  onClose,
}: QuotationDocumentActionsProps) {
  const btnBase =
    'touch-target inline-flex h-11 min-h-[44px] flex-1 items-center justify-center whitespace-nowrap rounded-lg px-2 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus min-[360px]:px-3 min-[360px]:text-xs sm:flex-initial sm:px-4 sm:text-sm';

  return (
    <div className="flex w-full items-center justify-end gap-2 print:hidden">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className={`${btnBase} border border-line-strong bg-surface-card text-ink hover:bg-surface`}
        >
          Close
        </button>
      )}
      {pdfDownloadUrl && (
        <a
          href={pdfDownloadUrl}
          download={`Quotation-${referenceNumber}.pdf`}
          className={`${btnBase} border border-line-strong bg-surface-card text-ink hover:bg-surface`}
        >
          Download PDF
        </a>
      )}
      {pdfDownloadUrl && onSharePdf && (
        <button
          type="button"
          disabled={sharing}
          onClick={onSharePdf}
          className={`${btnBase} border border-line-strong bg-surface-card text-ink hover:bg-surface disabled:opacity-50`}
        >
          {sharing ? 'Sharing...' : 'Share'}
        </button>
      )}
      <button
        type="button"
        onClick={() => window.print()}
        className={`${btnBase} bg-accent text-white hover:bg-accent-hover`}
      >
        Print
      </button>
    </div>
  );
}

export interface QuotationDocumentProps {
  quotation: AdminQuotationDetail;
  companyProfile: CompanyProfile | null;
  pdfDownloadUrl?: string;
  hideToolbar?: boolean;
  onShareResult?: (outcome: PdfShareOutcome | 'error', errorMessage?: string) => void;
}

export function QuotationDocument({
  quotation,
  companyProfile,
  pdfDownloadUrl,
  hideToolbar = false,
  onShareResult,
}: QuotationDocumentProps) {
  const [sharing, setSharing] = useState(false);
  const profile = quotation.companySnapshot ?? companyProfile;

  const handleSharePdf = async () => {
    if (!pdfDownloadUrl) return;
    setSharing(true);
    try {
      const { outcome } = await shareOrDownloadPdf({
        url: pdfDownloadUrl,
        filename: `Quotation-${quotation.referenceNumber}.pdf`,
        title: `Quotation ${quotation.referenceNumber}`,
      });
      onShareResult?.(outcome);
    } catch (err) {
      onShareResult?.('error', err instanceof Error ? err.message : 'Could not share PDF.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {!hideToolbar && (
        <div className="border-b border-line pb-3 print:hidden">
          <QuotationDocumentActions
            referenceNumber={quotation.referenceNumber}
            pdfDownloadUrl={pdfDownloadUrl}
            sharing={sharing}
            onSharePdf={() => void handleSharePdf()}
          />
        </div>
      )}

      <div className="quotation-print-page mx-auto max-w-4xl bg-white sm:rounded-xl sm:border sm:border-line sm:p-8 sm:shadow-sm print:border-none print:shadow-none print:p-0">
        <QuotationDocumentHeader profile={profile} quotation={quotation} />
        <QuotationBillTo quotation={quotation} />
        <QuotationItemsTable items={quotation.items} />
        <QuotationTotals quotation={quotation} />
        <QuotationFooter profile={profile} />
      </div>
    </div>
  );
}
