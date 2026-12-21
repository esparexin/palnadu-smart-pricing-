'use client';

import React, { useMemo } from 'react';
import type { AdminProductDetailResponse, ResolvedProductFieldDto } from '@palnadu/contracts';
import { useCatalogueMasters } from '../../hooks/use-catalogue-masters';
import { ProductCoreFields } from './product-core-fields';
import { initialOverviewPricing, ProductOverviewAlerts } from './product-overview-alerts';
import { useProductOverviewState } from './use-product-overview';

function toggleListId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id];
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
  const s = useProductOverviewState(
    product,
    initialOverviewPricing(product),
    onRefresh,
    onFieldsChange,
  );
  const f = s.fields;
  const effectiveCategories = useMemo(() => {
    const known = new Set(categories.map((c) => c.id));
    const missingAssigned = product.categories.filter((c) => !known.has(c.id));
    return missingAssigned.length > 0 ? [...categories, ...missingAssigned] : categories;
  }, [categories, product.categories]);

  return (
    <form onChangeCapture={s.markDirty} onSubmit={s.handleSave} className="space-y-4">
      <ProductOverviewAlerts
        mastersError={mastersError}
        specReviewRequired={product.specReviewRequired}
        error={s.error}
        successMessage={s.successMessage}
        onRetryMasters={() => void reloadMasters()}
        onConfirmSpecReview={() => void s.handleConfirmSpecReview()}
        onClearError={() => s.setError(null)}
        onClearSuccess={() => s.setSuccessMessage(null)}
      />

      <ProductCoreFields
        name={f.name}
        onNameChange={(v) => s.setField('name', v)}
        brandId={f.brandId}
        onBrandChange={(v) => s.setField('brandId', v)}
        brands={brands}
        onBrandCreated={addBrand}
        categories={effectiveCategories}
        selectedCategoryIds={f.selectedCategoryIds}
        onCategoryToggle={(id) =>
          s.setField('selectedCategoryIds', toggleListId(f.selectedCategoryIds, id))
        }
        onCategoryCreated={addCategory}
        templates={templates}
        templateId={f.templateId}
        onTemplateIdChange={(v) => s.setField('templateId', v)}
        unit={f.unit}
        unitId={f.unitId}
        onUnitChange={(unit, unitId) => s.updateFields({ unit, unitId })}
        model={f.model}
        modelId={f.modelId}
        onModelChange={(model, modelId) => s.updateFields({ model, modelId })}
        productRole={f.productRole}
        onProductRoleChange={(v) => s.setField('productRole', v)}
        mpn={f.mpn}
        onMpnChange={(v) => s.setField('mpn', v)}
        barcode={f.barcode}
        onBarcodeChange={(v) => s.setField('barcode', v)}
        gtin={f.gtin}
        onGtinChange={(v) => s.setField('gtin', v)}
        compatibleModelIds={f.compatibleModelIds}
        onCompatibleToggle={(id) =>
          s.setField('compatibleModelIds', toggleListId(f.compatibleModelIds, id))
        }
        units={units}
        models={models}
        onMasterReload={reloadMasters}
        specifications={f.specifications}
        onSpecificationsChange={(v) => s.setField('specifications', v)}
        onFieldsLoaded={s.handleFieldsLoaded}
        description={f.description}
        onDescriptionChange={(v) => s.setField('description', v)}
        pricing={s.pricing}
        onPricingChange={s.setPricing}
        status={f.status}
        onStatusChange={(v) => s.setField('status', v)}
        imagesCount={product.images.length}
        disabled={s.isSubmitting}
      />

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={s.isSubmitting}
          className="touch-target inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-50 sm:w-auto"
        >
          {s.isSubmitting ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
