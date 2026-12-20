'use client';

import React from 'react';
import Link from 'next/link';
import { useShop } from '../../context/shop-context';

export interface BasketSuccessViewProps {
  referenceNumber: string;
  createdAt: string;
  status?: 'submitted' | 'issued';
  deliveryStatus?: string;
  expectedResponseText?: string | null;
  onNewEnquiry: () => void;
}

export function BasketSuccessView({
  referenceNumber,
  createdAt,
  status = 'submitted',
  deliveryStatus,
  expectedResponseText,
  onNewEnquiry,
}: BasketSuccessViewProps) {
  const { href } = useShop();
  const formattedDate = new Date(createdAt).toLocaleString();

  return (
    <section className="mx-auto max-w-xl space-y-5 rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-6">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
        <svg
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {status === 'issued' ? 'Quote Issued' : 'Quote Request Sent'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {status === 'issued'
            ? 'Priced items are ready in Quotations. Unpriced items are marked Price Awaited.'
            : 'We received your request and will share your quote soon.'}
        </p>
        {expectedResponseText && (
          <p className="mt-1 text-xs font-medium text-emerald-700">
            Expected reply: {expectedResponseText}
          </p>
        )}
      </div>

      <div className="rounded-lg border border-line bg-surface p-4 text-left">
        <p className="text-xs font-medium text-ink-muted">Reference</p>
        <p className="mt-0.5 select-all font-mono text-lg font-bold text-accent sm:text-xl">
          {referenceNumber}
        </p>
        <p className="mt-1 text-xs text-ink-muted">{formattedDate}</p>
      </div>

      {deliveryStatus === 'failed' && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-left text-xs text-amber-900">
          Your request is saved under <strong className="font-mono">{referenceNumber}</strong>,
          though automated messaging could not be sent right now.
        </p>
      )}

      <div className="flex flex-col justify-center gap-2.5 sm:flex-row">
        <Link
          href={href('/quotations')}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          View Quotations
        </Link>
        <button
          type="button"
          onClick={onNewEnquiry}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-surface-card px-4 py-2 text-sm font-semibold text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
        >
          New Request
        </button>
        <Link
          href={href('/')}
          className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-line bg-surface-card px-5 py-2 text-sm font-semibold text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
        >
          Browse Products
        </Link>
      </div>
    </section>
  );
}
