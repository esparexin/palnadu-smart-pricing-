'use client';

import React from 'react';
import {
  formatPaiseDecimal,
  paiseToRupeeInput,
  type AdminProductDetailResponse,
  type ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import type { PricingState } from '@palnadu/ui/pricing-fields';
import { useCatalogueMasters } from '../../hooks/use-catalogue-masters';
import { ProductCoreFields } from './product-core-fields';
import { useProductOverviewState } from './use-product-overview';

function initialOverviewPricing(product: AdminProductDetailResponse): PricingState {
  const discountValueInput =
    product.discountType === 'percentage'
      ? (product.discountValue / 100).toString()
      : product.discountValue > 0
        ? formatPaiseDecimal(product.discountValue)
        : '0';
  return {
    mrpRupees: paiseToRupeeInput(product.mrpPaise),
    offerPriceRupees: paiseToRupeeInput(product.offerPricePaise),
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
  const s = useProductOverviewState(
    product,
    initialOverviewPricing(product),
    onRefresh,
    onFieldsChange,
  );

  return (
    <form onChangeCapture={s.markDirty} onSubmit={s.handleSave} className="space-y-4">
      {mastersError && (
        <InlineAlert
          tone="error"
          message={`Unable to load brands/categories: ${mastersError}`}
          action={{ label: 'Retry', onClick: () => void reloadMasters() }}
        />
      )}
      {product.specReviewRequired && (
        <InlineAlert
          tone="warning"
          message="Specification review requested: verify technical fields and confirm once accurate."
          action={{
            label: 'Confirm Specs Reviewed',
            onClick: () => void s.handleConfirmSpecReview(),
          }}
        />
      )}
      {s.error && <InlineAlert tone="error" message={s.error} onDismiss={() => s.setError(null)} />}
      {s.successMessage && (
        <InlineAlert
          tone="success"
          message={s.successMessage}
          onDismiss={() => s.setSuccessMessage(null)}
        />
      )}

      <ProductCoreFields
        name={s.name}
        onNameChange={s.setName}
        brandId={s.brandId}
        onBrandChange={s.setBrandId}
        brands={brands}
        onBrandCreated={addBrand}
        categories={categories}
        selectedCategoryIds={s.selectedCategoryIds}
        onCategoryToggle={(id) =>
          s.setSelectedCategoryIds((prev) =>
            prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
          )
        }
        onCategoryCreated={addCategory}
        templates={templates}
        templateId={s.templateId}
        onTemplateIdChange={s.setTemplateId}
        unit={s.unit}
        unitId={s.unitId}
        onUnitChange={(u, uid) => {
          s.setUnit(u);
          s.setUnitId(uid);
        }}
        model={s.model}
        modelId={s.modelId}
        onModelChange={(m, mid) => {
          s.setModel(m);
          s.setModelId(mid);
        }}
        productRole={s.productRole}
        onProductRoleChange={s.setProductRole}
        mpn={s.mpn}
        onMpnChange={s.setMpn}
        barcode={s.barcode}
        onBarcodeChange={s.setBarcode}
        gtin={s.gtin}
        onGtinChange={s.setGtin}
        compatibleModelIds={s.compatibleModelIds}
        onCompatibleToggle={(id) =>
          s.setCompatibleModelIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
          )
        }
        units={units}
        models={models}
        onMasterReload={reloadMasters}
        specifications={s.specifications}
        onSpecificationsChange={s.setSpecifications}
        onFieldsLoaded={s.handleFieldsLoaded}
        description={s.description}
        onDescriptionChange={s.setDescription}
        pricing={s.pricing}
        onPricingChange={s.setPricing}
        status={s.status}
        onStatusChange={s.setStatus}
        imagesCount={product.images.length}
        disabled={s.isSubmitting}
      />

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={s.isSubmitting}
          className="touch-target w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-lg bg-accent px-5 py-2 font-semibold text-sm text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {s.isSubmitting ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
