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

export interface QuotationDocumentProps {
  quotation: AdminQuotationDetail;
  companyProfile: CompanyProfile | null;
  pdfDownloadUrl?: string;
  onShareResult?: (outcome: PdfShareOutcome | 'error', errorMessage?: string) => void;
}

export function QuotationDocument({
  quotation,
  companyProfile,
  pdfDownloadUrl,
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
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-slate-900">Quotation Document Preview</h2>
          <p className="text-xs text-ink-muted">
            {quotation.companySnapshot
              ? 'Official shop-issued quotation document.'
              : 'Printable quotation document using current shop profile.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {pdfDownloadUrl && (
            <>
              <a
                href={pdfDownloadUrl}
                download={`Quotation-${quotation.referenceNumber}.pdf`}
                className="touch-target inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Download PDF
              </a>
              <button
                type="button"
                disabled={sharing}
                onClick={handleSharePdf}
                className="touch-target inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {sharing ? 'Preparing PDF...' : 'Share PDF'}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="touch-target inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Print / Save PDF
          </button>
        </div>
      </div>

      <div className="quotation-print-page mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm print:border-none print:shadow-none print:p-0">
        <QuotationDocumentHeader profile={profile} quotation={quotation} />
        <QuotationBillTo quotation={quotation} />
        <QuotationItemsTable items={quotation.items} />
        <QuotationTotals quotation={quotation} />
        <QuotationFooter profile={profile} />
      </div>
    </div>
  );
}
