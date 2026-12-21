'use client';

import React, { useState } from 'react';
import {
  getRelatedCategoryIds,
  PRODUCT_IMAGE_LIMITS,
  type ProductGroupId,
} from '@palnadu/contracts';
import { PricingFields } from '@palnadu/ui/pricing-fields';
import { ProductClassificationSection } from './product-classification-section';
import { ProductNameModelInputs } from './product-core-inputs';
import { ProductIdentifiersFields } from './product-identifiers-fields';
import {
  CoreVariantsPanel,
  ProductStatusField,
  type ProductCoreFieldsProps,
} from './product-core-sections';
import { ProductSpecsSection } from './product-specs-section';
import { QuickProductTypePicker } from './quick-product-presets';

export type { ProductCoreFieldsProps };

function getMissingPublishedImages(status: ProductCoreFieldsProps['status'], count?: number) {
  if (status !== 'published') return 0;
  return Math.max(0, PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED - (count ?? 0));
}

function ProductCoreIdentifiersBlock({
  props,
  disabled,
}: {
  props: ProductCoreFieldsProps;
  disabled: boolean;
}) {
  if (
    !props.onProductRoleChange ||
    !props.onMpnChange ||
    !props.onBarcodeChange ||
    !props.onGtinChange
  ) {
    return null;
  }
  return (
    <ProductIdentifiersFields
      productRole={props.productRole ?? 'main_product'}
      onProductRoleChange={props.onProductRoleChange}
      mpn={props.mpn ?? ''}
      onMpnChange={props.onMpnChange}
      barcode={props.barcode ?? ''}
      onBarcodeChange={props.onBarcodeChange}
      gtin={props.gtin ?? ''}
      onGtinChange={props.onGtinChange}
      disabled={disabled}
    />
  );
}

export function ProductCoreFields(props: ProductCoreFieldsProps) {
  const {
    name,
    onNameChange,
    model,
    onModelChange,
    brandId,
    onBrandChange,
    brands,
    onBrandCreated,
    categories,
    selectedCategoryIds,
    onCategoryToggle,
    onQuickPreset,
    onClearPreset,
    onCategoryCreated,
    templates,
    templateId,
    onTemplateIdChange,
    units,
    specifications,
    onSpecificationsChange,
    onFieldsLoaded,
    disabled,
  } = props;
  const isDisabled = Boolean(disabled);
  const [selectedGroup, setSelectedGroup] = useState<ProductGroupId | null>(null);
  const relatedCategoryIds = React.useMemo(
    () => getRelatedCategoryIds(selectedGroup, categories, selectedCategoryIds),
    [selectedGroup, categories, selectedCategoryIds],
  );
  const missingImages = getMissingPublishedImages(props.status, props.imagesCount);

  return (
    <div className="space-y-3">
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
        {onQuickPreset && (
          <QuickProductTypePicker
            categories={categories}
            selectedCategoryIds={selectedCategoryIds}
            specifications={specifications}
            selectedGroup={selectedGroup}
            onGroupChange={setSelectedGroup}
            disabled={isDisabled}
            onSelectPreset={onQuickPreset}
            onClearPreset={onClearPreset}
          />
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <ProductNameModelInputs
            name={name}
            onNameChange={onNameChange}
            model={model}
            onModelChange={onModelChange}
            disabled={isDisabled}
          />

          <div className="md:col-span-2">
            <ProductClassificationSection
              brandId={brandId}
              onBrandChange={onBrandChange}
              brands={brands}
              onBrandCreated={onBrandCreated}
              categories={categories}
              selectedCategoryIds={selectedCategoryIds}
              relatedCategoryIds={relatedCategoryIds}
              deferEmptyList={Boolean(onQuickPreset)}
              onCategoryToggle={onCategoryToggle}
              onCategoryCreated={onCategoryCreated}
              disabled={isDisabled}
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-3">
          <ProductSpecsSection
            selectedCategoryIds={selectedCategoryIds}
            categories={categories}
            units={units}
            templates={templates}
            templateId={templateId}
            onTemplateIdChange={onTemplateIdChange}
            specifications={specifications}
            onChange={onSpecificationsChange}
            onFieldsLoaded={onFieldsLoaded}
            disabled={isDisabled}
          />
        </div>

        <ProductCoreIdentifiersBlock props={props} disabled={isDisabled} />

        <div className="border-t border-slate-100 pt-2.5">
          <PricingFields
            disabled={isDisabled}
            value={props.pricing}
            onChange={props.onPricingChange}
            rightSlot={
              <ProductStatusField
                status={props.status}
                disabled={isDisabled}
                onChange={props.onStatusChange}
              />
            }
          />
          {missingImages > 0 && (
            <p className="mt-1.5 text-xs text-amber-800">
              Add at least {missingImages} more image{missingImages === 1 ? '' : 's'} before
              publishing (currently {props.imagesCount ?? 0}).
            </p>
          )}
        </div>

        {props.imagesSlot && (
          <div className="border-t border-slate-100 pt-2.5">{props.imagesSlot}</div>
        )}
      </div>

      <CoreVariantsPanel variantsSlot={props.variantsSlot} variantsCount={props.variantsCount} />
    </div>
  );
}
