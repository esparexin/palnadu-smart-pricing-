'use client';

import React from 'react';
import {
  PRODUCT_IMAGE_LIMITS,
  type BrandResponse,
  type CategoryResponse,
  type FormTemplateDto,
  type MasterModelDto,
  type MasterUnitDto,
  type ProductRole,
  type ProductStatus,
  type ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import type { PricingState } from '@palnadu/ui/pricing-fields';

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
  productRole?: ProductRole;
  onProductRoleChange?: (role: ProductRole) => void;
  mpn?: string;
  onMpnChange?: (val: string) => void;
  barcode?: string;
  onBarcodeChange?: (val: string) => void;
  gtin?: string;
  onGtinChange?: (val: string) => void;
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

export function ProductStatusField({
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

export function CoreVariantsPanel({
  variantsSlot,
  variantsCount = 0,
}: {
  variantsSlot?: React.ReactNode;
  variantsCount?: number;
}) {
  if (!variantsSlot) return null;
  return (
    <details
      open={variantsCount > 0}
      className="group rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none text-sm font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
        <span>Variants{variantsCount > 0 ? ` (${variantsCount})` : ' (optional)'}</span>
        <span
          aria-hidden="true"
          className="text-slate-400 transition-transform group-open:rotate-180"
        >
          ▾
        </span>
      </summary>
      <div className="mt-3">{variantsSlot}</div>
    </details>
  );
}
