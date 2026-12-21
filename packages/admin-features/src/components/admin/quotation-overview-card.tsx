import React from 'react';
import {
  formatCurrencyFromPaise,
  formatCustomerAddress,
  type AdminQuotationDetail,
} from '@palnadu/contracts';

const formatInr = (paise: number) => formatCurrencyFromPaise(paise, { maximumFractionDigits: 0 });

export interface QuotationOverviewCardProps {
  quotation: AdminQuotationDetail;
}

export function QuotationOverviewCard({ quotation }: QuotationOverviewCardProps) {
  const formattedAddress = formatCustomerAddress(quotation.customerAddress);
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Customer Details</h2>
        <div className="text-sm font-medium text-slate-900">{quotation.customerName}</div>
        <div className="space-y-1 text-xs text-slate-600">
          {quotation.customerEmail && <div>Email: {quotation.customerEmail}</div>}
          {quotation.customerPhone && <div>Phone: {quotation.customerPhone}</div>}
        </div>
        {formattedAddress && (
          <div className="space-y-0.5 border-t border-slate-100 pt-2 text-xs text-slate-600">
            <div className="font-semibold text-slate-700">Quotation / Site Address</div>
            <div className="whitespace-pre-line">{formattedAddress}</div>
          </div>
        )}
        {quotation.customerNotes && (
          <div className="mt-2 rounded bg-slate-50 p-2.5 text-xs text-slate-600 border border-slate-100 whitespace-pre-line">
            {quotation.customerNotes}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2 space-y-3">
        <h2 className="text-sm font-bold text-slate-900">Commercial Financial Summary</h2>
        <div className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-3">
          <div>
            <div className="text-xs text-slate-500">Gross Subtotal</div>
            <div className="font-mono text-base font-semibold text-slate-900">
              {formatInr(quotation.subtotalPaise)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Product Line Discounts</div>
            <div className="font-mono text-base font-semibold text-accent">
              -{formatInr(quotation.discountTotalPaise)}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Estimated Total</div>
            <div className="font-mono text-lg font-black text-accent">
              {formatInr(quotation.grandTotalPaise)}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
