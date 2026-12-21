'use client';

import React, { useState } from 'react';
import type { AdminQuotationDetail } from '@palnadu/contracts';
import { formatInr } from './quotation-document-sections';

type QuotationItem = AdminQuotationDetail['items'][number];

const MAX_COLLAPSED_WORDS = 7;

function summarizeTitle(name: string): { short: string; truncated: boolean } {
  const words = name.trim().split(/\s+/);
  if (words.length <= MAX_COLLAPSED_WORDS && name.length <= 48) {
    return { short: name, truncated: false };
  }
  const sliced = words.slice(0, MAX_COLLAPSED_WORDS).join(' ');
  const concise = sliced.length > 48 ? `${sliced.slice(0, 45).trimEnd()}` : sliced;
  return { short: `${concise.replace(/[,;:]+$/, '')}…`, truncated: true };
}

function ItemMetaText({ item }: { item: QuotationItem }) {
  const details = [
    item.variantModel ? `Model: ${item.variantModel}` : null,
    item.sku ? `SKU: ${item.sku}` : null,
    item.requestedSpecs || null,
  ].filter(Boolean);
  if (details.length === 0) return null;
  return (
    <div className="mt-0.5 break-words font-mono text-[11px] text-ink-muted">
      {details.join(' · ')}
    </div>
  );
}

function MobileItemPriceSummary({ item, expanded }: { item: QuotationItem; expanded: boolean }) {
  if (item.pricingStatus !== 'quoted') {
    return (
      <span className="font-semibold text-amber-700">
        · {item.pricingStatus === 'not_available' ? 'Excluded' : 'Price awaited'}
      </span>
    );
  }
  return (
    <span className="font-mono">
      · {formatInr(item.finalUnitPricePaise)}/{item.unit}
      {expanded &&
        item.discountAmountPaise > 0 &&
        ` (MRP ${formatInr(item.offerPricePaise || item.mrpPaise)})`}
    </span>
  );
}

function MobileQuotationItemRow({ item, index }: { item: QuotationItem; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const { short, truncated } = summarizeTitle(item.productName);
  const hasSpecs = Boolean(item.variantModel || item.sku || item.requestedSpecs);
  const expandable = truncated || hasSpecs;
  const lineRightText =
    item.pricingStatus === 'quoted'
      ? formatInr(item.lineTotalPaise)
      : item.pricingStatus === 'not_available'
        ? 'N/A'
        : 'Awaited';

  return (
    <li className="space-y-1 py-2.5 text-xs">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="break-words text-sm font-semibold text-ink">
            <span className="mr-1 font-mono text-xs font-normal text-ink-muted">{index + 1}.</span>
            {expanded || !truncated ? item.productName : short}
            {item.itemType === 'unlisted' && (
              <span className="ml-1.5 text-[11px] font-medium text-amber-700">(Custom)</span>
            )}
          </div>
          {expanded && <ItemMetaText item={item} />}
        </div>
        <div className="shrink-0 text-right font-mono text-sm font-bold text-ink">
          {lineRightText}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-ink-muted">
        <div className="flex flex-wrap items-center gap-x-2">
          <span className="font-medium text-ink">
            Qty: {item.quantity} {item.unit}
          </span>
          <MobileItemPriceSummary item={item} expanded={expanded} />
        </div>
        {expandable && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex min-h-[36px] items-center text-[11px] font-semibold text-accent hover:underline"
          >
            {expanded ? 'Less' : 'Full details'}
          </button>
        )}
      </div>
    </li>
  );
}

export function QuotationItemsTable({ items }: { items: QuotationItem[] }) {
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
                  <ItemMetaText item={item} />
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
