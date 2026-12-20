'use client';

import React from 'react';
import Link from 'next/link';
import {
  formatCurrencyFromPaise,
  type AdminQuotationDetail,
  type QuotationStatus,
} from '@palnadu/contracts';

const formatCurrency = (paise: number) =>
  formatCurrencyFromPaise(paise, { maximumFractionDigits: 0 });

function getStatusBadge(status: QuotationStatus) {
  switch (status) {
    case 'submitted':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'draft':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'issued':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'delivered':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'rejected':
      return 'bg-rose-100 text-rose-800 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-200';
  }
}

function handleRowKeyDown(e: React.KeyboardEvent, onSelect: () => void) {
  if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    onSelect();
  }
}

function handleReviewClick(e: React.MouseEvent, onSelect: () => void) {
  e.stopPropagation();
  if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
    e.preventDefault();
    onSelect();
  }
}

export function QuotationMobileCard({
  quotation: q,
  onSelect,
}: {
  quotation: AdminQuotationDetail;
  onSelect: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      onKeyDown={(e) => handleRowKeyDown(e, onSelect)}
      tabIndex={0}
      role="button"
      aria-label={`Review quotation ${q.referenceNumber}`}
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-mono text-sm font-bold text-blue-600">{q.referenceNumber}</div>
          <div className="font-medium text-sm text-slate-900 break-words">{q.customerName}</div>
        </div>
        <span
          className={`shrink-0 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${getStatusBadge(q.status)}`}
        >
          {q.status}
        </span>
      </div>
      <div className="flex items-center justify-between text-xs text-slate-500 border-t border-slate-100 pt-2">
        <span>
          {q.items.length} items · {new Date(q.createdAt).toLocaleDateString()}
        </span>
        <span className="font-mono font-bold text-slate-900">
          {formatCurrency(q.grandTotalPaise)}
        </span>
      </div>
      <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
        <Link
          href={`/admin/quotations/${q.id}`}
          onClick={(e) => handleReviewClick(e, onSelect)}
          className="touch-target inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Review
        </Link>
      </div>
    </div>
  );
}

export function QuotationTableRow({
  quotation: q,
  onSelect,
}: {
  quotation: AdminQuotationDetail;
  onSelect: () => void;
}) {
  return (
    <tr
      onClick={onSelect}
      onKeyDown={(e) => handleRowKeyDown(e, onSelect)}
      tabIndex={0}
      role="button"
      aria-label={`Review quotation ${q.referenceNumber}`}
      className="hover:bg-slate-50 transition cursor-pointer focus-visible:outline-none focus-visible:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <td className="px-4 py-3 font-mono font-bold text-blue-600">
        <Link
          href={`/admin/quotations/${q.id}`}
          onClick={(e) => handleReviewClick(e, onSelect)}
          className="hover:underline"
        >
          {q.referenceNumber}
        </Link>
      </td>
      <td className="px-4 py-3 font-medium text-slate-900 break-words">{q.customerName}</td>
      <td className="px-4 py-3 text-xs text-slate-500 break-all">
        {q.customerPhone || q.customerEmail || '—'}
      </td>
      <td className="px-4 py-3">
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider ${getStatusBadge(q.status)}`}
        >
          {q.status}
        </span>
      </td>
      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">{q.items.length} items</td>
      <td className="px-4 py-3 text-right font-mono font-semibold text-slate-900 whitespace-nowrap">
        {formatCurrency(q.grandTotalPaise)}
      </td>
      <td className="px-4 py-3 text-right text-xs text-slate-500 whitespace-nowrap">
        {new Date(q.createdAt).toLocaleDateString()}
      </td>
      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
        <Link
          href={`/admin/quotations/${q.id}`}
          onClick={(e) => handleReviewClick(e, onSelect)}
          className="touch-target inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
        >
          Review
        </Link>
      </td>
    </tr>
  );
}
