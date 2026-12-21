'use client';

import React, { useMemo, useState } from 'react';
import {
  getRelatedCategoryIds,
  resolveMatchedQuickPresets,
  type ProductGroupId,
} from '@palnadu/contracts';
import { PricingFields } from '@palnadu/ui/pricing-fields';
import { ProductClassificationSection } from './product-classification-section';
import { getMissingPublishedImages, ProductCoreIdentifiersBlock } from './product-core-identifiers';
import { ProductNameModelInputs } from './product-core-inputs';
import {
  CoreVariantsPanel,
  ProductStatusField,
  type ProductCoreFieldsProps,
} from './product-core-sections';
import { ProductSpecsSection } from './product-specs-section';
import { QuickProductTypePicker } from './quick-product-presets';

export type { ProductCoreFieldsProps };

export function ProductCoreFields(props: ProductCoreFieldsProps) {
  const isDisabled = Boolean(props.disabled);
  const { categories, selectedCategoryIds, onQuickPreset } = props;
  const [selectedGroup, setSelectedGroup] = useState<ProductGroupId | null>(null);
  const relatedCategoryIds = useMemo(
    () => getRelatedCategoryIds(selectedGroup, categories, selectedCategoryIds),
    [selectedGroup, categories, selectedCategoryIds],
  );
  const hasQuickPresets = useMemo(
    () => Boolean(onQuickPreset) && resolveMatchedQuickPresets(categories).length > 0,
    [onQuickPreset, categories],
  );
  const missingImages = getMissingPublishedImages(props.status, props.imagesCount);

  return (
    <div className="space-y-3">
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
        {onQuickPreset && (
          <QuickProductTypePicker
            categories={categories}
            selectedCategoryIds={selectedCategoryIds}
            specifications={props.specifications}
            selectedGroup={selectedGroup}
            onGroupChange={setSelectedGroup}
            disabled={isDisabled}
            onSelectPreset={onQuickPreset}
            onClearPreset={props.onClearPreset}
          />
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <ProductNameModelInputs
            name={props.name}
            onNameChange={props.onNameChange}
            model={props.model}
            onModelChange={props.onModelChange}
            disabled={isDisabled}
          />

          <div className="md:col-span-2">
            <ProductClassificationSection
              brandId={props.brandId}
              onBrandChange={props.onBrandChange}
              brands={props.brands}
              onBrandCreated={props.onBrandCreated}
              categories={categories}
              selectedCategoryIds={selectedCategoryIds}
              relatedCategoryIds={relatedCategoryIds}
              deferEmptyList={hasQuickPresets}
              onCategoryToggle={props.onCategoryToggle}
              onCategoryCreated={props.onCategoryCreated}
              disabled={isDisabled}
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-3">
          <ProductSpecsSection
            selectedCategoryIds={selectedCategoryIds}
            categories={categories}
            units={props.units}
            templates={props.templates}
            templateId={props.templateId}
            onTemplateIdChange={props.onTemplateIdChange}
            specifications={props.specifications}
            onChange={props.onSpecificationsChange}
            onFieldsLoaded={props.onFieldsLoaded}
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
