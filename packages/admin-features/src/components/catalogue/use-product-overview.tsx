'use client';

import { useCallback, useRef, useState } from 'react';
import type {
  AdminProductDetailResponse,
  ProductRole,
  ProductStatus,
  ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { productPricing, type PricingState } from '@palnadu/ui/pricing-fields';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { cleanSpecificationsForSave, validateProductCore } from '../../lib/dynamic-specs';

export function useProductOverviewState(
  product: AdminProductDetailResponse,
  initialPricing: PricingState,
  onRefresh: () => void,
  onFieldsChange?: (fields: ResolvedProductFieldDto[]) => void,
) {
  const [name, setName] = useState(product.name);
  const [productRole, setProductRole] = useState<ProductRole>(
    product.productRole ?? 'main_product',
  );
  const [model, setModel] = useState(product.model ?? '');
  const [modelId, setModelId] = useState(product.modelId ?? '');
  const [mpn, setMpn] = useState(product.mpn ?? '');
  const [barcode, setBarcode] = useState(product.barcode ?? '');
  const [gtin, setGtin] = useState(product.gtin ?? '');
  const [unit, setUnit] = useState(product.unit);
  const [unitId, setUnitId] = useState(product.unitId ?? '');
  const [brandId, setBrandId] = useState(product.brandId ?? '');
  const [templateId, setTemplateId] = useState<string | null>(product.templateId ?? null);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    product.categories.map((c) => c.id),
  );
  const [compatibleModelIds, setCompatibleModelIds] = useState<string[]>(
    product.compatibleModelIds ?? [],
  );
  const [specifications, setSpecifications] = useState<Record<string, unknown>>(
    product.specifications ?? {},
  );
  const [resolvedFields, setResolvedFields] = useState<ResolvedProductFieldDto[]>([]);
  const [description, setDescription] = useState(product.description ?? '');
  const [status, setStatus] = useState<ProductStatus>(product.status);
  const [pricing, setPricing] = useState<PricingState>(initialPricing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const activity = useWorkflowActivity(isSubmitting);
  const submitLock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleFieldsLoaded = useCallback(
    (fields: ResolvedProductFieldDto[]) => {
      setResolvedFields(fields);
      onFieldsChange?.(fields);
    },
    [onFieldsChange],
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);
    setSuccessMessage(null);

    const prices = productPricing(pricing);
    const validationErr = validateProductCore({
      name,
      status,
      imageCount: product.images.length,
      mrpPaise: prices.mrpPaise,
      offerPricePaise: prices.offerPricePaise,
      fields: resolvedFields,
      specifications,
    });
    if (validationErr) return setError(validationErr);

    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await apiClient.catalogue.updateProduct(product.id, {
        name: name.trim(),
        brandId: brandId || null,
        templateId,
        categoryIds: selectedCategoryIds,
        productRole,
        model: model.trim() || null,
        modelId: modelId || null,
        mpn: mpn.trim() || null,
        barcode: barcode.trim() || null,
        gtin: gtin.trim() || null,
        unit: unit.trim() || 'piece',
        unitId: unitId || null,
        compatibleModelIds,
        specifications: cleanSpecificationsForSave(specifications, resolvedFields),
        description: description.trim() || null,
        status,
        ...prices,
      });
      setSuccessMessage('Product updated.');
      activity.markSaved();
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update product');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  const handleConfirmSpecReview = async () => {
    if (submitLock.current) return;
    submitLock.current = true;
    setIsSubmitting(true);
    setError(null);
    try {
      await apiClient.catalogue.updateProduct(product.id, { specReviewRequired: false });
      setSuccessMessage('Specifications marked as reviewed.');
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to confirm specification review');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    name,
    setName,
    productRole,
    setProductRole,
    model,
    setModel,
    modelId,
    setModelId,
    mpn,
    setMpn,
    barcode,
    setBarcode,
    gtin,
    setGtin,
    unit,
    setUnit,
    unitId,
    setUnitId,
    brandId,
    setBrandId,
    templateId,
    setTemplateId,
    selectedCategoryIds,
    setSelectedCategoryIds,
    compatibleModelIds,
    setCompatibleModelIds,
    specifications,
    setSpecifications,
    description,
    setDescription,
    status,
    setStatus,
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
