'use client';

import React, { useState } from 'react';
import type { AdminQuotationDetail, CompanyProfile } from '@palnadu/contracts';
import { shareOrDownloadPdf, type PdfShareOutcome } from './pdf-share';
import {
  formatInr,
  QuotationBillTo,
  QuotationDocumentHeader,
  QuotationFooter,
  QuotationTotals,
} from './quotation-document-sections';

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
          <p className="text-xs text-slate-500">
            Official printable document using{' '}
            {quotation.companySnapshot ? 'persisted issued snapshot' : 'live company profile'}.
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

        <div className="my-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b-2 border-slate-300 bg-slate-100 font-bold uppercase text-slate-700">
              <tr>
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">Item &amp; Specifications</th>
                <th className="py-2.5 px-2 text-center">Unit</th>
                <th className="py-2.5 px-2 text-center">Qty</th>
                <th className="py-2.5 px-3 text-right">Unit Rate</th>
                <th className="py-2.5 px-3 text-right">Discount</th>
                <th className="py-2.5 px-3 text-right">Net Price</th>
                <th className="py-2.5 px-3 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {quotation.items.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50/50">
                  <td className="py-2.5 px-3 font-mono text-slate-400">{idx + 1}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-slate-900">
                      {item.productName}
                      {item.itemType === 'unlisted' && (
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          Unlisted
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {item.variantModel ? `Model: ${item.variantModel}` : null}
                      {item.sku ? ` | SKU: ${item.sku}` : null}
                      {item.requestedSpecs ? ` | ${item.requestedSpecs}` : null}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-center text-slate-600">{item.unit}</td>
                  <td className="py-2.5 px-2 text-center font-bold text-slate-900">
                    {item.quantity}
                  </td>
                  {item.pricingStatus === 'quoted' ? (
                    <>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                        {formatInr(item.offerPricePaise || item.mrpPaise)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                        {item.discountAmountPaise > 0
                          ? `-${formatInr(item.discountAmountPaise)}`
                          : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-medium text-slate-900">
                        {formatInr(item.finalUnitPricePaise)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                        {formatInr(item.lineTotalPaise)}
                      </td>
                    </>
                  ) : (
                    <td
                      colSpan={4}
                      className="py-2.5 px-3 text-right text-xs font-semibold text-amber-800"
                    >
                      {item.pricingStatus === 'not_available'
                        ? 'Not Available (Excluded from Total)'
                        : 'Price Awaited'}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <QuotationTotals quotation={quotation} />
        <QuotationFooter profile={profile} />
      </div>
    </div>
  );
}
