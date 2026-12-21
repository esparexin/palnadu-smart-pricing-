'use client';

import React from 'react';
import {
  MobileQuotationItemRow,
  QuotationItemMetaText,
  type QuotationLineItem,
} from './quotation-document-mobile-row';
import { formatInr } from './quotation-document-sections';

export function QuotationItemsTable({ items }: { items: QuotationLineItem[] }) {
  return (
    <div className="my-3 sm:my-6">
      <ul className="divide-y divide-line border-y border-line sm:hidden print:hidden">
        {items.map((item, idx) => (
          <MobileQuotationItemRow key={item.id} item={item} index={idx} />
        ))}
      </ul>

      <div className="hidden overflow-x-auto sm:block print:block">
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
            {items.map((item, idx) => (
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
                  <QuotationItemMetaText item={item} />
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
    </div>
  );
}
