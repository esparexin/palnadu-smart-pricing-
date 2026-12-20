'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import type { AdminQuotationDetail } from '@palnadu/contracts';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { TabList } from '@palnadu/ui/tablist';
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

        <TabList
          ariaLabel="Quotation view"
          tabs={[
            { id: 'review', label: 'Commercial Review' },
            { id: 'document', label: 'Printable Document' },
          ]}
          activeId={activeTab}
          onSelect={setActiveTab}
          className="flex rounded-lg border border-line bg-surface-card p-1 shadow-sm"
        />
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
