'use client';

import React from 'react';
import type { QuotationRevisionDto } from '@palnadu/contracts';

function formatInr(paise: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(paise / 100);
}

export function QuotationRevisionsList({ revisions }: { revisions?: QuotationRevisionDto[] }) {
  if (!revisions || revisions.length === 0) return null;
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
      <h2 className="text-sm font-bold text-slate-900">
        Issued Revision History ({revisions.length})
      </h2>
      <div className="divide-y divide-slate-100 text-xs">
        {revisions.map((rev) => (
          <div key={rev.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <div>
              <span className="font-mono font-bold text-slate-900">
                Revision #{rev.revisionNumber}
              </span>
              <span className="ml-2 text-slate-500">
                {new Date(rev.createdAt).toLocaleString()}
              </span>
            </div>
            <div className="font-mono font-semibold text-slate-900">
              {rev.itemsSnapshot.filter((i) => i.pricingStatus === 'quoted').length} quoted ·{' '}
              {formatInr(rev.grandTotalPaise)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
