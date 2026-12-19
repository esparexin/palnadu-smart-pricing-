'use client';

import React, { useState } from 'react';
import {
  PRODUCT_IMAGE_LIMITS,
  slugify,
  type BrandResponse,
  type CategoryResponse,
  type FormTemplateDto,
  type MasterModelDto,
  type MasterUnitDto,
  type ProductStatus,
  type ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { PricingFields, type PricingState } from '@palnadu/ui/pricing-fields';
import { MasterUnitModelFields } from './master-unit-model-fields';
import { ProductClassificationSection } from './product-classification-section';
import { ProductSpecsSection } from './product-specs-section';
import {
  getRelatedCategoryIds,
  QuickProductTypePicker,
  type ProductGroupId,
} from './quick-product-presets';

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
  onQuickPreset?: (categoryId: string, specDefaults: Record<string, unknown>) => void;
  onCategoryCreated: (cat: CategoryResponse) => void;
  templates?: FormTemplateDto[];
  templateId?: string | null;
  onTemplateIdChange?: (id: string | null) => void;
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
  onFieldsLoaded: (fields: ResolvedProductFieldDto[]) => void;
  description: string;
  onDescriptionChange: (val: string) => void;
  pricing: PricingState;
  onPricingChange: (next: PricingState) => void;
  status: ProductStatus;
  onStatusChange: (next: ProductStatus) => void;
  variantsSlot?: React.ReactNode;
  variantsCount?: number;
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
  onSlugChange?: (val: string) => void;
  disabled: boolean;
}) {
  const [showSlug, setShowSlug] = useState(false);
  if (!onSlugChange) return null;
  if (!showSlug) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-1.5 text-xs text-slate-600">
        <span className="truncate font-mono">URL: /{slug || 'auto-generated'}</span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowSlug(true)}
          className="inline-flex min-h-[32px] shrink-0 items-center rounded px-2 font-medium text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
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
          className="inline-flex min-h-[32px] items-center rounded px-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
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
          onChange={(e) => onSlugChange(e.target.value.toLowerCase())}
          onBlur={() => onSlugChange(slugify(slug))}
          placeholder="e.g. 4mp-fixed-dome-camera"
          className={fieldInputClass(false, 'emerald', 'font-mono')}
        />
      )}
    </FormField>
  );
}

function CollapsibleSection({
  title,
  open,
  children,
}: {
  title: string;
  open?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details
      open={open}
      className="group rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none text-sm font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
        <span>{title}</span>
        <span
          aria-hidden="true"
          className="text-slate-400 transition-transform group-open:rotate-180"
        >
          ▾
        </span>
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}

function ProductStatusRow({
  status,
  imagesCount,
  disabled,
  onChange,
}: {
  status: ProductStatus;
  imagesCount: number;
  disabled: boolean;
  onChange: (next: ProductStatus) => void;
}) {
  const missingImages = PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED - imagesCount;
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="p-status" className="text-sm font-medium text-slate-700">
          Status
        </label>
        <select
          id="p-status"
          disabled={disabled}
          value={status}
          onChange={(e) => onChange(e.target.value as ProductStatus)}
          className={fieldInputClass(false, 'emerald', 'w-full sm:w-auto')}
        >
          <option value="draft">Draft (incomplete fields allowed)</option>
          <option value="published">
            Published (requires {PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED}+ images &amp; required
            specs)
          </option>
          <option value="archived">Archived</option>
        </select>
      </div>
      {status === 'published' && missingImages > 0 && (
        <p className="text-xs text-amber-800">
          Add at least {missingImages} more image{missingImages === 1 ? '' : 's'} before publishing
          (currently {imagesCount}).
        </p>
      )}
    </div>
  );
}

function hasConfiguredPricing(pricing: PricingState): boolean {
  return (
    Boolean(parseFloat(pricing.mrpRupees)) ||
    Boolean(parseFloat(pricing.offerPriceRupees)) ||
    pricing.discountType !== 'none'
  );
}

function hasMoreProductDetails(props: ProductCoreFieldsProps): boolean {
  return (
    Boolean(props.modelId || props.unitId || props.description.trim()) ||
    props.compatibleModelIds.length > 0
  );
}

function CoreOptionalPanels({ props }: { props: ProductCoreFieldsProps }) {
  const {
    pricing,
    onPricingChange,
    model,
    modelId,
    unit,
    unitId,
    onUnitChange,
    onModelChange,
    compatibleModelIds,
    onCompatibleToggle,
    units,
    models,
    brandId,
    selectedCategoryIds,
    onMasterReload,
    description,
    onDescriptionChange,
    slug,
    onSlugChange,
    variantsSlot,
    variantsCount,
    imagesSlot,
    imagesCount,
    status,
    onStatusChange,
    disabled,
  } = props;
  const hasPricing = hasConfiguredPricing(pricing);
  const hasMoreDetails = hasMoreProductDetails(props);
  const safeVariantsCount = variantsCount ?? 0;
  const safeImagesCount = imagesCount ?? 0;
  const isDisabled = disabled ?? false;

  return (
    <>
      <CollapsibleSection title="Pricing & Discounts (optional)" open={hasPricing}>
        <PricingFields disabled={isDisabled} value={pricing} onChange={onPricingChange} />
      </CollapsibleSection>

      <CollapsibleSection title="Unit & Description (optional)" open={hasMoreDetails}>
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="lg:col-span-2">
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
              disabled={isDisabled}
            />
          </div>
          <FormField id="p-desc" label="Description">
            {(controlProps) => (
              <textarea
                {...controlProps}
                rows={2}
                disabled={isDisabled}
                value={description}
                onChange={(e) => onDescriptionChange(e.target.value)}
                placeholder="Optional product notes or technical overview..."
                className={fieldInputClass(false, 'emerald', 'min-h-[44px]')}
              />
            )}
          </FormField>
        </div>
        <div className="mt-3">
          <SlugFieldToggle slug={slug ?? ''} onSlugChange={onSlugChange} disabled={isDisabled} />
        </div>
      </CollapsibleSection>

      {variantsSlot && (
        <CollapsibleSection
          title={`Variants${safeVariantsCount > 0 ? ` (${safeVariantsCount})` : ' (optional)'}`}
          open={safeVariantsCount > 0}
        >
          {variantsSlot}
        </CollapsibleSection>
      )}

      {imagesSlot && (
        <CollapsibleSection
          title={`Images${safeImagesCount > 0 ? ` (${safeImagesCount})` : ' (optional for draft)'}`}
          open={safeImagesCount > 0 || status === 'published'}
        >
          {imagesSlot}
        </CollapsibleSection>
      )}

      <ProductStatusRow
        status={status}
        imagesCount={safeImagesCount}
        disabled={isDisabled}
        onChange={onStatusChange}
      />
    </>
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

  return (
    <div className="space-y-4">
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        {onQuickPreset && (
          <QuickProductTypePicker
            categories={categories}
            selectedCategoryIds={selectedCategoryIds}
            specifications={specifications}
            selectedGroup={selectedGroup}
            onGroupChange={setSelectedGroup}
            disabled={isDisabled}
            onSelectPreset={onQuickPreset}
          />
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <FormField id="p-name" label="Product Name" required>
            {(controlProps) => (
              <input
                {...controlProps}
                type="text"
                required
                disabled={isDisabled}
                value={name}
                onChange={(e) => onNameChange(e.target.value)}
                placeholder="e.g. 4MP Fixed Dome Camera"
                className={fieldInputClass(false)}
              />
            )}
          </FormField>

          <FormField id="p-model" label="Model No">
            {(controlProps) => (
              <input
                {...controlProps}
                type="text"
                disabled={isDisabled}
                value={model}
                onChange={(e) => onModelChange(e.target.value, '')}
                placeholder="e.g. CP-URC-DC24PL2"
                className={fieldInputClass(false)}
              />
            )}
          </FormField>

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
      </div>

      <CoreOptionalPanels props={props} />
    </div>
  );
}
