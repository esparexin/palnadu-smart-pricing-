import React from 'react';
import {
  formatCurrencyFromPaise,
  formatCustomerAddress,
  type AdminQuotationDetail,
} from '@palnadu/contracts';
import { QuotationFooter, QuotationTotals } from './quotation-document-footer';
import { QuotationDocumentHeader } from './quotation-document-header';

export { QuotationDocumentHeader, QuotationFooter, QuotationTotals };

export const formatInr = (paise: number): string =>
  formatCurrencyFromPaise(paise, { maximumFractionDigits: 2 });

export function QuotationBillTo({ quotation }: { quotation: AdminQuotationDetail }) {
  const formattedAddress = formatCustomerAddress(quotation.customerAddress);
  const hasSecondary = Boolean(
    quotation.customerPhone ||
    quotation.customerEmail ||
    quotation.customerNotes ||
    formattedAddress,
  );

  return (
    <div className="my-4 border-b border-line pb-3 sm:my-6 sm:grid sm:grid-cols-2 sm:gap-4 sm:rounded-lg sm:border-0 sm:bg-slate-50 sm:p-4 print:grid print:grid-cols-2 print:gap-4 print:rounded-lg print:bg-slate-50 print:p-4">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          Prepared For:{' '}
        </span>
        <span className="text-sm font-bold text-slate-900">{quotation.customerName}</span>
        {formattedAddress && (
          <div className="mt-1.5 hidden sm:block print:block">
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Quotation / Site Address:
            </div>
            <div className="mt-0.5 whitespace-pre-line text-xs text-slate-700">
              {formattedAddress}
            </div>
          </div>
        )}
        <div className="mt-1 hidden sm:block print:block">
          {quotation.customerPhone && (
            <div className="text-xs text-slate-600">Phone: {quotation.customerPhone}</div>
          )}
          {quotation.customerEmail && (
            <div className="text-xs text-slate-600">Email: {quotation.customerEmail}</div>
          )}
        </div>
      </div>

      {quotation.customerNotes && (
        <div className="hidden sm:block print:block">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Project / Site Notes:
          </div>
          <div className="mt-1 whitespace-pre-line text-xs italic text-slate-600">
            {quotation.customerNotes}
          </div>
        </div>
      )}

      {hasSecondary && (
        <details className="mt-1 sm:hidden print:hidden">
          <summary className="inline-flex min-h-[44px] cursor-pointer items-center text-xs font-semibold text-accent">
            Customer address, contact &amp; notes
          </summary>
          <div className="space-y-1 pt-1 text-xs text-slate-600">
            {formattedAddress && (
              <div>
                <div className="font-semibold text-slate-700">Quotation / Site Address</div>
                <div className="whitespace-pre-line text-slate-700">{formattedAddress}</div>
              </div>
            )}
            {quotation.customerPhone && <div>Phone: {quotation.customerPhone}</div>}
            {quotation.customerEmail && <div>Email: {quotation.customerEmail}</div>}
            {quotation.customerNotes && (
              <div className="mt-1 whitespace-pre-line italic">
                Notes: {quotation.customerNotes}
              </div>
            )}
          </div>
        </details>
      )}
    </div>
  );
}
