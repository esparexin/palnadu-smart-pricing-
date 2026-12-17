'use client';

import React, { useState } from 'react';
import {
  slugify,
  type BrandResponse,
  type CategoryAttributeDto,
  type CategoryResponse,
  type MasterModelDto,
  type MasterUnitDto,
  type ProductStatus,
} from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { PricingFields, type PricingState } from '@palnadu/ui/pricing-fields';
import { MasterUnitModelFields } from './master-unit-model-fields';
import { ProductClassificationSection } from './product-classification-section';
import { ProductSpecsSection } from './product-specs-section';

export interface ProductCoreFieldsProps {
  name: string;
  onNameChange: (val: string) => void;
  slug?: string;
  onSlugChange?: (val: string) => void;
  brandId: string;
  onBrandChange: (val: string) => void;
  brands: BrandResponse[];
  onBrandCreated: (brand: BrandResponse) => void;
  categories: CategoryResponse[];
  selectedCategoryIds: string[];
  onCategoryToggle: (id: string) => void;
  onCategoryCreated: (cat: CategoryResponse) => void;
  unit: string;
  unitId: string;
  onUnitChange: (unit: string, unitId: string) => void;
  model: string;
  modelId: string;
  onModelChange: (model: string, modelId: string) => void;
  compatibleModelIds: string[];
  onCompatibleToggle: (id: string) => void;
  units: MasterUnitDto[];
  models: MasterModelDto[];
  onMasterReload: () => Promise<void>;
  specifications: Record<string, unknown>;
  onSpecificationsChange: (next: Record<string, unknown>) => void;
  onAttributesLoaded: (attrs: CategoryAttributeDto[]) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  pricing: PricingState;
  onPricingChange: (next: PricingState) => void;
  status: ProductStatus;
  onStatusChange: (next: ProductStatus) => void;
  imagesSlot?: React.ReactNode;
  imagesCount?: number;
  disabled?: boolean;
}

function SlugFieldToggle({
  slug,
  onSlugChange,
  disabled,
}: {
  slug: string;
  onSlugChange: (val: string) => void;
  disabled: boolean;
}) {
  const [showSlug, setShowSlug] = useState(false);
  if (!showSlug) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
        <span className="truncate font-mono">URL: /{slug || 'auto-generated'}</span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowSlug(true)}
          className="shrink-0 font-medium text-emerald-700 hover:text-emerald-800"
        >
          Edit URL
        </button>
      </div>
    );
  }
  return (
    <FormField
      id="p-slug"
      label="URL Slug"
      required
      rightAction={
        <button
          type="button"
          onClick={() => setShowSlug(false)}
          className="text-xs font-medium text-slate-500 hover:text-slate-700"
        >
          Hide
        </button>
      }
    >
      {(controlProps) => (
        <input
          {...controlProps}
          type="text"
          required
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          disabled={disabled}
          value={slug}
          onChange={(e) => onSlugChange(slugify(e.target.value))}
          placeholder="e.g. 4mp-fixed-dome-camera"
          className={fieldInputClass(false, 'emerald', 'font-mono')}
        />
      )}
    </FormField>
  );
}

export function ProductCoreFields({
  name,
  onNameChange,
  slug = '',
  onSlugChange,
  brandId,
  onBrandChange,
  brands,
  onBrandCreated,
  categories,
  selectedCategoryIds,
  onCategoryToggle,
  onCategoryCreated,
  unit,
  unitId,
  onUnitChange,
  model,
  modelId,
  onModelChange,
  compatibleModelIds,
  onCompatibleToggle,
  units,
  models,
  onMasterReload,
  specifications,
  onSpecificationsChange,
  onAttributesLoaded,
  description,
  onDescriptionChange,
  pricing,
  onPricingChange,
  status,
  onStatusChange,
  imagesSlot,
  imagesCount = 0,
  disabled = false,
}: ProductCoreFieldsProps) {
  const hasPricing =
    Boolean(parseFloat(pricing.mrpRupees)) ||
    Boolean(parseFloat(pricing.offerPriceRupees)) ||
    pricing.discountType !== 'none';
  const hasMoreDetails =
    Boolean(model || modelId || unitId || description.trim()) || compatibleModelIds.length > 0;

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <FormField id="p-name" label="Product Name" required>
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              required
              disabled={disabled}
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              placeholder="e.g. 4MP Fixed Dome Camera"
              className={fieldInputClass(false)}
            />
          )}
        </FormField>

        {onSlugChange && (
          <SlugFieldToggle slug={slug} onSlugChange={onSlugChange} disabled={disabled} />
        )}

        <ProductClassificationSection
          brandId={brandId}
          onBrandChange={onBrandChange}
          brands={brands}
          onBrandCreated={onBrandCreated}
          categories={categories}
          selectedCategoryIds={selectedCategoryIds}
          onCategoryToggle={onCategoryToggle}
          onCategoryCreated={onCategoryCreated}
          disabled={disabled}
        />

        <div className="border-t border-slate-100 pt-3">
          <ProductSpecsSection
            selectedCategoryIds={selectedCategoryIds}
            categories={categories}
            units={units}
            specifications={specifications}
            onChange={onSpecificationsChange}
            onAttributesLoaded={onAttributesLoaded}
            disabled={disabled}
          />
        </div>
      </div>

      <details
        open={hasPricing}
        className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
      >
        <summary className="cursor-pointer select-none text-sm font-semibold text-slate-900">
          Pricing &amp; Discounts (optional)
        </summary>
        <div className="mt-3">
          <PricingFields disabled={disabled} value={pricing} onChange={onPricingChange} />
        </div>
      </details>

      <details
        open={hasMoreDetails}
        className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
      >
        <summary className="cursor-pointer select-none text-sm font-semibold text-slate-900">
          Unit, Model &amp; Description (optional)
        </summary>
        <div className="mt-3 space-y-3">
          <MasterUnitModelFields
            unit={unit}
            unitId={unitId}
            onUnitChange={onUnitChange}
            model={model}
            modelId={modelId}
            onModelChange={onModelChange}
            compatibleModelIds={compatibleModelIds}
            onCompatibleToggle={onCompatibleToggle}
            units={units}
            models={models}
            brandId={brandId}
            primaryCategoryId={selectedCategoryIds[0]}
            onMasterReload={onMasterReload}
            disabled={disabled}
          />
          <div>
            <label htmlFor="p-desc" className="block font-medium text-slate-700 text-xs">
              Description
            </label>
            <textarea
              id="p-desc"
              rows={2}
              disabled={disabled}
              value={description}
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder="Optional product notes or technical overview..."
              className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>
      </details>

      {imagesSlot && (
        <details
          open={imagesCount > 0 || status === 'published'}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
        >
          <summary className="cursor-pointer select-none text-sm font-semibold text-slate-900">
            Images{imagesCount > 0 ? ` (${imagesCount})` : ' (optional for draft)'}
          </summary>
          <div className="mt-3">{imagesSlot}</div>
        </details>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <label htmlFor="p-status" className="text-xs font-semibold text-slate-700">
          Status
        </label>
        <select
          id="p-status"
          disabled={disabled}
          value={status}
          onChange={(e) => onStatusChange(e.target.value as ProductStatus)}
          className="touch-target rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
        >
          <option value="draft">Draft</option>
          <option value="published">Published (requires 2+ images)</option>
          <option value="archived">Archived</option>
        </select>
      </div>
    </div>
  );
}
