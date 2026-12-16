'use client';

import React, { useRef, useState } from 'react';
import {
  PRODUCT_IMAGE_LIMITS,
  type AdminProductDetailResponse,
  type CategoryAttributeDto,
  type ProductStatus,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { PricingFields, productPricing, type PricingState } from '@palnadu/ui/pricing-fields';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { useCatalogueMasters } from '../../hooks/use-catalogue-masters';
import { cleanSpecificationsForSave, validateDynamicRequiredSpecs } from '../../lib/dynamic-specs';
import { MasterInfoSection } from './master-info-section';
import { MasterUnitModelFields } from './master-unit-model-fields';
import { ProductClassificationSection } from './product-classification-section';
import { ProductSpecsSection } from './product-specs-section';

export function ProductOverviewCard({
  product,
  onRefresh,
}: {
  product: AdminProductDetailResponse;
  onRefresh: () => void;
}) {
  const { brands, categories, units, models, reloadMasters, addBrand, addCategory } =
    useCatalogueMasters();
  const [name, setName] = useState(product.name);
  const [model, setModel] = useState(product.model ?? '');
  const [modelId, setModelId] = useState(product.modelId ?? '');
  const [unit, setUnit] = useState(product.unit);
  const [unitId, setUnitId] = useState(product.unitId ?? '');
  const [brandId, setBrandId] = useState(product.brandId ?? '');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    product.categories.map((c) => c.id),
  );
  const [compatibleModelIds, setCompatibleModelIds] = useState<string[]>(
    product.compatibleModelIds ?? [],
  );
  const [specifications, setSpecifications] = useState<Record<string, unknown>>(
    product.specifications ?? {},
  );
  const [dynamicAttrs, setDynamicAttrs] = useState<CategoryAttributeDto[]>([]);
  const [description, setDescription] = useState(product.description ?? '');
  const [status, setStatus] = useState<ProductStatus>(product.status);

  const [pricing, setPricing] = useState<PricingState>({
    mrpRupees: (product.mrpPaise / 100).toFixed(2),
    offerPriceRupees: (product.offerPricePaise / 100).toFixed(2),
    discountType: product.discountType,
    discountValueInput:
      product.discountType === 'percentage'
        ? (product.discountValue / 100).toString()
        : (product.discountValue / 100).toFixed(2),
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const activity = useWorkflowActivity(isSubmitting);
  const submitLock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);
    setSuccessMessage(null);

    const specErr = validateDynamicRequiredSpecs(dynamicAttrs, specifications);
    if (specErr) return setError(specErr);

    const prices = productPricing(pricing);
    if (prices.mrpPaise > 0 && prices.offerPricePaise > prices.mrpPaise) {
      return setError('Offer price cannot exceed MRP.');
    }
    if (status === 'published' && product.images.length < PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED) {
      return setError(
        `Cannot publish: At least ${PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED} images required.`,
      );
    }

    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await apiClient.catalogue.updateProduct(product.id, {
        name: name.trim(),
        brandId: brandId || null,
        categoryIds: selectedCategoryIds,
        model: model.trim() || null,
        modelId: modelId || null,
        unit: unit.trim() || 'piece',
        unitId: unitId || null,
        compatibleModelIds,
        specifications: cleanSpecificationsForSave(specifications, dynamicAttrs),
        description: description.trim() || null,
        status,
        ...prices,
      });
      setSuccessMessage('Product updated successfully.');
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
    <form onChangeCapture={activity.markDirty} onSubmit={handleSave} className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="font-semibold text-base text-slate-900">Master Data &amp; Pricing</h2>
          <p className="text-xs text-slate-500">
            Update classification, dynamic specifications, models, units, and pricing.
          </p>
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="touch-target w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-md bg-emerald-600 px-5 py-2 font-semibold text-xs text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : 'Save Product Changes'}
        </button>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-3 text-red-800 text-xs" role="alert">
          {error}
        </div>
      )}
      {successMessage && (
        <div className="rounded-md bg-emerald-50 p-3 text-emerald-800 text-xs" role="status">
          {successMessage}
        </div>
      )}

      <ProductClassificationSection
        brandId={brandId}
        onBrandChange={setBrandId}
        brands={brands}
        onBrandCreated={addBrand}
        status={status}
        onStatusChange={setStatus}
        categories={categories}
        selectedCategoryIds={selectedCategoryIds}
        onCategoryToggle={(id) =>
          setSelectedCategoryIds((prev) =>
            prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
          )
        }
        onCategoryCreated={addCategory}
        disabled={isSubmitting}
      />

      <MasterInfoSection
        name={name}
        onNameChange={setName}
        description={description}
        onDescriptionChange={setDescription}
        disabled={isSubmitting}
      >
        <MasterUnitModelFields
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
          brands={brands}
          brandId={brandId}
          primaryCategoryId={selectedCategoryIds[0]}
          onMasterReload={reloadMasters}
          disabled={isSubmitting}
        />
      </MasterInfoSection>

      <ProductSpecsSection
        selectedCategoryIds={selectedCategoryIds}
        categories={categories}
        units={units}
        brands={brands}
        specifications={specifications}
        onChange={setSpecifications}
        onAttributesLoaded={setDynamicAttrs}
        disabled={isSubmitting}
      />

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <PricingFields disabled={isSubmitting} value={pricing} onChange={setPricing} />
      </div>
    </form>
  );
}
