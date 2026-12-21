'use client';

import { useCallback, useRef, useState } from 'react';
import type { AdminProductDetailResponse, ResolvedProductFieldDto } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { productPricing, type PricingState } from '@palnadu/ui/pricing-fields';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { validateProductCore } from '../../lib/dynamic-specs';
import {
  buildOverviewUpdatePayload,
  initialOverviewFields,
  type OverviewFieldsState,
} from './product-overview-payload';

export function useProductOverviewState(
  product: AdminProductDetailResponse,
  initialPricing: PricingState,
  onRefresh: () => void,
  onFieldsChange?: (fields: ResolvedProductFieldDto[]) => void,
) {
  const [fields, setFields] = useState<OverviewFieldsState>(() => initialOverviewFields(product));
  const [resolvedFields, setResolvedFields] = useState<ResolvedProductFieldDto[]>([]);
  const [pricing, setPricing] = useState<PricingState>(initialPricing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const activity = useWorkflowActivity(isSubmitting);
  const submitLock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const setField = useCallback(
    <K extends keyof OverviewFieldsState>(key: K, value: OverviewFieldsState[K]) => {
      setFields((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const updateFields = useCallback((patch: Partial<OverviewFieldsState>) => {
    setFields((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleFieldsLoaded = useCallback(
    (loaded: ResolvedProductFieldDto[]) => {
      setResolvedFields(loaded);
      onFieldsChange?.(loaded);
    },
    [onFieldsChange],
  );

  const runAction = async (fn: () => Promise<void>, fallbackError: string) => {
    if (submitLock.current) return;
    submitLock.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      await fn();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : fallbackError);
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    const prices = productPricing(pricing);
    const validationErr = validateProductCore({
      name: fields.name,
      status: fields.status,
      imageCount: product.images.length,
      mrpPaise: prices.mrpPaise,
      offerPricePaise: prices.offerPricePaise,
      fields: resolvedFields,
      specifications: fields.specifications,
    });
    if (validationErr) return setError(validationErr);

    await runAction(async () => {
      await apiClient.catalogue.updateProduct(
        product.id,
        buildOverviewUpdatePayload(fields, resolvedFields, prices),
      );
      setSuccessMessage('Product updated.');
      activity.markSaved();
      onRefresh();
    }, 'Failed to update product');
  };

  const handleConfirmSpecReview = () =>
    runAction(async () => {
      await apiClient.catalogue.updateProduct(product.id, { specReviewRequired: false });
      setSuccessMessage('Specifications marked as reviewed.');
      onRefresh();
    }, 'Failed to confirm specification review');

  return {
    fields,
    setField,
    updateFields,
    pricing,
    setPricing,
    isSubmitting,
    markDirty: activity.markDirty,
    error,
    setError,
    successMessage,
    setSuccessMessage,
    handleFieldsLoaded,
    handleConfirmSpecReview,
    handleSave,
  };
}
