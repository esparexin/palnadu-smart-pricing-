'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdminQuotationDetail, CompanyProfile, QuotationStatus } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';

export function useQuotationDetailState(
  id: string,
  onSaved?: (quotation: AdminQuotationDetail) => void,
) {
  const [quotation, setQuotation] = useState<AdminQuotationDetail | null>(null);
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const { notify } = useNotification();
  useWorkflowActivity(actionLoading);
  const actionLock = useRef(false);

  const fetchData = useCallback(() => {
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
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const runAction = async (action: () => Promise<AdminQuotationDetail>, fallbackMsg: string) => {
    if (!id || actionLock.current) return;
    actionLock.current = true;
    setActionLoading(true);
    try {
      const updated = await action();
      setQuotation(updated);
      onSaved?.(updated);
    } catch (err) {
      notify({ type: 'error', message: err instanceof Error ? err.message : fallbackMsg });
    } finally {
      actionLock.current = false;
      setActionLoading(false);
    }
  };

  return {
    quotation,
    setQuotation,
    companyProfile,
    loading,
    error,
    actionLoading,
    fetchData,
    handleStatusChange: (newStatus: QuotationStatus) =>
      runAction(
        () => apiClient.quotations.updateQuotationStatus(id, newStatus),
        'Failed to update quotation status',
      ),
    handleRetryDelivery: () =>
      runAction(() => apiClient.quotations.retryDelivery(id), 'Failed to retry WhatsApp delivery'),
  };
}
