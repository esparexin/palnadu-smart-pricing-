'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { useNotification } from '@palnadu/ui/notification-context';
import type { AdminQuotationDetail, CompanyProfile, QuotationStatus } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { LoadingState } from '@palnadu/ui/loading-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { QuotationDocument } from '../admin/quotation-document';
import { QuotationStatusBar } from '../admin/quotation-status-bar';
import { QuotationItemsTable } from '../admin/quotation-items-table';
import { QuotationOverviewCard } from '../admin/quotation-overview-card';
import { QuotationPendingPanel } from '../admin/quotation-pending-panel';
import { QuotationRevisionsList } from '../admin/quotation-revisions-list';

export default function QuotationDetailWorkflow({
  id,
  onClose,
  onSaved,
}: {
  id: string;
  onClose?: () => void;
  onSaved?: (quotation: AdminQuotationDetail) => void;
}) {
  const [quotation, setQuotation] = useState<AdminQuotationDetail | null>(null);
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const { notify } = useNotification();
  useWorkflowActivity(actionLoading);
  const actionLock = useRef(false);
  const [activeTab, setActiveTab] = useState<'review' | 'document'>('review');

  const fetchData = () => {
    if (!id) return;
    setLoading(true);
    setError(null);

    Promise.all([
      apiClient.quotations.getQuotationById(id),
      apiClient.settings.getCompanyProfile().catch(() => null),
    ])
      .then(([q, cp]) => {
        setQuotation(q);
        setCompanyProfile(cp);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load quotation');
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleStatusChange = async (newStatus: QuotationStatus) => {
    if (!id || actionLock.current) return;
    actionLock.current = true;
    setActionLoading(true);
    try {
      const updated = await apiClient.quotations.updateQuotationStatus(id, newStatus);
      setQuotation(updated);
      onSaved?.(updated);
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update quotation status',
      });
    } finally {
      actionLock.current = false;
      setActionLoading(false);
    }
  };

  const handleRetryDelivery = async () => {
    if (!id || actionLock.current) return;
    actionLock.current = true;
    setActionLoading(true);
    try {
      const updated = await apiClient.quotations.retryDelivery(id);
      setQuotation(updated);
      onSaved?.(updated);
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to retry WhatsApp delivery',
      });
    } finally {
      actionLock.current = false;
      setActionLoading(false);
    }
  };

  if (loading) return <LoadingState label="Loading quotation details..." />;
  if (error || !quotation) {
    return (
      <ErrorState
        title="Error Loading Quotation"
        message={error || 'Quotation not found'}
        retry={fetchData}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header and Breadcrumbs */}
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Quotation {quotation.referenceNumber}
          </h1>
        </div>

        {/* View Tabs */}
        <div className="flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('review')}
            className={`touch-target rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'review'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Commercial Review
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('document')}
            className={`touch-target rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'document'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            Printable Document
          </button>
        </div>
      </div>

      {activeTab === 'document' ? (
        <QuotationDocument quotation={quotation} companyProfile={companyProfile} />
      ) : (
        <div className="space-y-6">
          <QuotationStatusBar
            quotation={quotation}
            actionLoading={actionLoading}
            onStatusChange={handleStatusChange}
            onRetryDelivery={handleRetryDelivery}
          />
          <QuotationOverviewCard quotation={quotation} />
          <QuotationPendingPanel
            quotation={quotation}
            onUpdated={(updated) => {
              setQuotation(updated);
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
