'use client';

import type React from 'react';
import { useRef, useState } from 'react';
import { apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';

export function useProductVariantsActions(productId: string, onRefresh: () => void) {
  const [isAdding, setIsAdding] = useState(false);
  const [sku, setSku] = useState('');
  const [model, setModel] = useState('');
  const [mpn, setMpn] = useState('');
  const [barcode, setBarcode] = useState('');
  const [gtin, setGtin] = useState('');
  const [options, setOptions] = useState<Record<string, unknown>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const activity = useWorkflowActivity(isSubmitting);
  const submitLock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const { notify } = useNotification();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);
    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await apiClient.catalogue.createVariant(productId, {
        sku: sku.trim() || undefined,
        model: model.trim() || undefined,
        mpn: mpn.trim() || null,
        barcode: barcode.trim() || null,
        gtin: gtin.trim() || null,
        options,
      });
      setSku('');
      setModel('');
      setMpn('');
      setBarcode('');
      setGtin('');
      setOptions({});
      setIsAdding(false);
      activity.markSaved();
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create variant');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDeleteId || submitLock.current) return;
    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await apiClient.catalogue.deleteVariant(productId, pendingDeleteId);
      setPendingDeleteId(null);
      onRefresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete variant';
      setError(message);
      notify({ type: 'error', message });
      setPendingDeleteId(null);
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    isAdding,
    setIsAdding,
    sku,
    setSku,
    model,
    setModel,
    mpn,
    setMpn,
    barcode,
    setBarcode,
    gtin,
    setGtin,
    options,
    setOptions,
    isSubmitting,
    markDirty: activity.markDirty,
    error,
    setError,
    pendingDeleteId,
    setPendingDeleteId,
    handleCreate,
    handleDelete,
  };
}
