'use client';

import React from 'react';
import type { GuestQuotationDetail } from '@palnadu/contracts';
import { formatQuotationStatus, QuotationRowActions } from './guest-quotation-parts';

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
  return (
    <>
      <div className="space-y-2.5 md:hidden">
        {quotations.map((q) => (
          <div
            key={q.id}
            className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-mono text-sm font-bold text-blue-600">{q.referenceNumber}</div>
                <div className="text-xs text-slate-500">
                  {new Date(q.createdAt).toLocaleDateString()} · {q.requestedItems.length}{' '}
                  {q.requestedItems.length === 1 ? 'item' : 'items'}
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-700">
                {formatQuotationStatus(q.status)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <QuotationRowActions
                quotation={q}
                pdfUrl={getPdfUrl(q.id)}
                isSharing={sharingId === q.id}
                mobile
                onSelect={() => onSelect(q)}
                onShare={() => onShare(q)}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <table className="w-full text-left text-sm text-slate-700">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800">
            <tr>
              <th scope="col" className="px-4 py-2.5">
                Reference
              </th>
              <th scope="col" className="px-4 py-2.5">
                Date
              </th>
              <th scope="col" className="px-4 py-2.5">
                Items
              </th>
              <th scope="col" className="px-4 py-2.5">
                Status
              </th>
              <th scope="col" className="px-4 py-2.5">
                Email
              </th>
              <th scope="col" className="px-4 py-2.5 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {quotations.map((q) => (
              <tr key={q.id} className="hover:bg-slate-50">
                <td className="px-4 py-2.5 font-mono font-bold text-blue-600">
                  {q.referenceNumber}
                </td>
                <td className="px-4 py-2.5 text-xs text-slate-500">
                  {new Date(q.createdAt).toLocaleDateString()}
                </td>
                <td className="px-4 py-2.5">{q.requestedItems.length}</td>
                <td className="px-4 py-2.5 text-xs font-semibold text-slate-700">
                  {formatQuotationStatus(q.status)}
                </td>
                <td className="px-4 py-2.5 text-xs text-slate-600">{q.customerEmail || '—'}</td>
                <td className="space-x-2 px-4 py-2.5 text-right">
                  <QuotationRowActions
                    quotation={q}
                    pdfUrl={getPdfUrl(q.id)}
                    isSharing={sharingId === q.id}
                    onSelect={() => onSelect(q)}
                    onShare={() => onShare(q)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
