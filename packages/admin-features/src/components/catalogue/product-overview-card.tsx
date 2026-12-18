'use client';

import React, { useCallback, useRef, useState } from 'react';
import type {
  AdminProductDetailResponse,
  ProductStatus,
  ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { productPricing, type PricingState } from '@palnadu/ui/pricing-fields';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { useCatalogueMasters } from '../../hooks/use-catalogue-masters';
import { cleanSpecificationsForSave, validateProductCore } from '../../lib/dynamic-specs';
import { ProductCoreFields } from './product-core-fields';

function initialOverviewPricing(product: AdminProductDetailResponse): PricingState {
  const discountValueInput =
    product.discountType === 'percentage'
      ? (product.discountValue / 100).toString()
      : product.discountValue > 0
        ? (product.discountValue / 100).toFixed(2)
        : '0';
  return {
    mrpRupees: product.mrpPaise > 0 ? (product.mrpPaise / 100).toFixed(2) : '',
    offerPriceRupees: product.offerPricePaise > 0 ? (product.offerPricePaise / 100).toFixed(2) : '',
    discountType: product.discountType,
    discountValueInput,
  };
}

export function ProductOverviewCard({
  product,
  onRefresh,
  onFieldsChange,
}: {
  product: AdminProductDetailResponse;
  onRefresh: () => void;
  onFieldsChange?: (fields: ResolvedProductFieldDto[]) => void;
}) {
  const {
    brands,
    categories,
    units,
    models,
    templates,
    mastersError,
    reloadMasters,
    addBrand,
    addCategory,
  } = useCatalogueMasters();
  const [name, setName] = useState(product.name);
  const [model, setModel] = useState(product.model ?? '');
  const [modelId, setModelId] = useState(product.modelId ?? '');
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
  const [pricing, setPricing] = useState<PricingState>(() => initialOverviewPricing(product));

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
        model: model.trim() || null,
        modelId: modelId || null,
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

  return (
    <form onChangeCapture={activity.markDirty} onSubmit={handleSave} className="space-y-4">
      {mastersError && (
        <InlineAlert
          tone="error"
          message={`Unable to load brands/categories: ${mastersError}`}
          action={{ label: 'Retry', onClick: () => void reloadMasters() }}
        />
      )}
      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}
      {successMessage && (
        <InlineAlert
          tone="success"
          message={successMessage}
          onDismiss={() => setSuccessMessage(null)}
        />
      )}

      <ProductCoreFields
        name={name}
        onNameChange={setName}
        brandId={brandId}
        onBrandChange={setBrandId}
        brands={brands}
        onBrandCreated={addBrand}
        categories={categories}
        selectedCategoryIds={selectedCategoryIds}
        onCategoryToggle={(id) =>
          setSelectedCategoryIds((prev) =>
            prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
          )
        }
        onCategoryCreated={addCategory}
        templates={templates}
        templateId={templateId}
        onTemplateIdChange={setTemplateId}
        unit={unit}
        unitId={unitId}
        onUnitChange={(u, uid) => {
          setUnit(u);
          setUnitId(uid);
        }}
        model={model}
        modelId={modelId}
        onModelChange={(m, mid) => {
          setModel(m);
          setModelId(mid);
        }}
        compatibleModelIds={compatibleModelIds}
        onCompatibleToggle={(id) =>
          setCompatibleModelIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
          )
        }
        units={units}
        models={models}
        onMasterReload={reloadMasters}
        specifications={specifications}
        onSpecificationsChange={setSpecifications}
        onFieldsLoaded={handleFieldsLoaded}
        description={description}
        onDescriptionChange={setDescription}
        pricing={pricing}
        onPricingChange={setPricing}
        status={status}
        onStatusChange={setStatus}
        imagesCount={product.images.length}
        disabled={isSubmitting}
      />

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="touch-target w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-lg bg-emerald-600 px-5 py-2 font-semibold text-sm text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
