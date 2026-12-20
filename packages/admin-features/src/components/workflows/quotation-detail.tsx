'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { AdminQuotationDetail } from '@palnadu/contracts';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { QuotationDocument } from '../admin/quotation-document';
import { QuotationItemsTable } from '../admin/quotation-items-table';
import { QuotationOverviewCard } from '../admin/quotation-overview-card';
import { QuotationPendingPanel } from '../admin/quotation-pending-panel';
import { QuotationRevisionsList } from '../admin/quotation-revisions-list';
import { QuotationStatusBar } from '../admin/quotation-status-bar';
import { useQuotationDetailState } from './quotation-detail-state';

export default function QuotationDetailWorkflow({
  id,
  headingLevel = 'h1',
  onClose,
  onSaved,
}: {
  id: string;
  headingLevel?: 'h1' | 'h2';
  onClose?: () => void;
  onSaved?: (quotation: AdminQuotationDetail) => void;
}) {
  const Heading = headingLevel;
  const [activeTab, setActiveTab] = useState<'review' | 'document'>('review');
  const state = useQuotationDetailState(id, onSaved);

  if (state.loading) return <LoadingState label="Loading quotation details..." />;
  if (state.error || !state.quotation) {
    return (
      <ErrorState
        title="Error Loading Quotation"
        message={state.error || 'Quotation not found'}
        retry={state.fetchData}
      />
    );
  }

  const { quotation } = state;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <nav className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            {!onClose && (
              <>
                <Link href="/admin/quotations" className="hover:text-blue-600 focus:underline">
                  Quotations
                </Link>
                <span aria-hidden="true">/</span>
              </>
            )}
            <span className="font-semibold text-slate-900 font-mono">
              {quotation.referenceNumber}
            </span>
          </nav>
          <Heading className="text-2xl font-bold tracking-tight text-ink">
            Quotation {quotation.referenceNumber}
          </Heading>
        </div>

        <div
          role="tablist"
          aria-label="Quotation view"
          className="flex rounded-lg border border-line bg-surface-card p-1 shadow-sm"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'review'}
            onClick={() => setActiveTab('review')}
            className={`touch-target rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'review'
                ? 'bg-accent text-white shadow-sm'
                : 'text-ink-muted hover:bg-surface'
            }`}
          >
            Commercial Review
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'document'}
            onClick={() => setActiveTab('document')}
            className={`touch-target rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'document'
                ? 'bg-accent text-white shadow-sm'
                : 'text-ink-muted hover:bg-surface'
            }`}
          >
            Printable Document
          </button>
        </div>
      </div>

      {activeTab === 'document' ? (
        <QuotationDocument quotation={quotation} companyProfile={state.companyProfile} />
      ) : (
        <div className="space-y-6">
          <QuotationStatusBar
            quotation={quotation}
            actionLoading={state.actionLoading}
            onStatusChange={state.handleStatusChange}
            onRetryDelivery={state.handleRetryDelivery}
          />
          <QuotationOverviewCard quotation={quotation} />
          <QuotationPendingPanel
            quotation={quotation}
            onUpdated={(updated) => {
              state.setQuotation(updated);
              onSaved?.(updated);
            }}
          />
          <QuotationItemsTable items={quotation.items} />
          <QuotationRevisionsList revisions={quotation.revisions} />
        </div>
      )}
    </div>
  );
}
