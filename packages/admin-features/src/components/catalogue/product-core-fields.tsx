'use client';

import React, { useState } from 'react';
import {
  PRODUCT_IMAGE_LIMITS,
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
  onClearPreset?: () => void;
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

function ProductStatusField({
  status,
  disabled,
  onChange,
}: {
  status: ProductStatus;
  disabled: boolean;
  onChange: (next: ProductStatus) => void;
}) {
  return (
    <FormField id="p-status" label="Status">
      {(controlProps) => (
        <select
          {...controlProps}
          disabled={disabled}
          value={status}
          onChange={(e) => onChange(e.target.value as ProductStatus)}
          className={fieldInputClass(false)}
        >
          <option value="draft">Draft (incomplete allowed)</option>
          <option value="published">
            Published ({PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED}+ image &amp; specs)
          </option>
          <option value="archived">Archived</option>
        </select>
      )}
    </FormField>
  );
}

function CoreOptionalPanels({ props }: { props: ProductCoreFieldsProps }) {
  const { variantsSlot, variantsCount } = props;
  const safeVariantsCount = variantsCount ?? 0;

  if (!variantsSlot) return null;
  return (
    <CollapsibleSection
      title={`Variants${safeVariantsCount > 0 ? ` (${safeVariantsCount})` : ' (optional)'}`}
      open={safeVariantsCount > 0}
    >
      {variantsSlot}
    </CollapsibleSection>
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

  const missingImages =
    props.status === 'published'
      ? Math.max(0, PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED - (props.imagesCount ?? 0))
      : 0;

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

      <CoreOptionalPanels props={props} />
    </div>
  );
}
