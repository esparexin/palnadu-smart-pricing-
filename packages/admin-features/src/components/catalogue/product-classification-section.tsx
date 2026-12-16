'use client';

import React, { useState } from 'react';
import type { BrandResponse, CategoryResponse, ProductStatus } from '@palnadu/contracts';
import { BrandModal } from './brand-modal';
import { CategoryModal } from './category-modal';

export interface ProductClassificationSectionProps {
  brandId: string;
  onBrandChange: (brandId: string) => void;
  brands: BrandResponse[];
  onBrandCreated?: (brand: BrandResponse) => void;
  status: ProductStatus;
  onStatusChange: (status: ProductStatus) => void;
  categories: CategoryResponse[];
  selectedCategoryIds: string[];
  onCategoryToggle: (categoryId: string) => void;
  onCategoryCreated?: (category: CategoryResponse) => void;
  onSelectAllCategories?: () => void;
  onDeselectAllCategories?: () => void;
  disabled?: boolean;
}

export function ProductClassificationSection({
  brandId,
  onBrandChange,
  brands,
  onBrandCreated,
  status,
  onStatusChange,
  categories,
  selectedCategoryIds,
  onCategoryToggle,
  onCategoryCreated,
  onSelectAllCategories,
  onDeselectAllCategories,
  disabled = false,
}: ProductClassificationSectionProps) {
  const [brandModalOpen, setBrandModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <h2 className="font-semibold text-base text-slate-900 border-b border-slate-100 pb-2">
        Classification &amp; Publication Status
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="p-brand" className="block font-medium text-slate-700 text-xs">
              Manufacturer Brand
            </label>
            {onBrandCreated && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => setBrandModalOpen(true)}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                + Add Brand
              </button>
            )}
          </div>
          <select
            id="p-brand"
            disabled={disabled}
            value={brandId}
            onChange={(e) => onBrandChange(e.target.value)}
            className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
          >
            <option value="">No Brand Assigned</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="p-status" className="block font-medium text-slate-700 text-xs">
            Publication Status
          </label>
          <select
            id="p-status"
            disabled={disabled}
            value={status}
            onChange={(e) => onStatusChange(e.target.value as ProductStatus)}
            className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
          >
            <option value="draft">Draft (Private in Admin)</option>
            <option value="published">Published (Storefront Active)</option>
            <option value="archived">Archived (Decommissioned)</option>
          </select>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="font-medium text-slate-700 text-xs">
            Categories (Select Applicable Taxonomies)
            {selectedCategoryIds.length > 0 && (
              <span className="ml-1.5 font-normal text-slate-500">
                ({selectedCategoryIds.length} of {categories.length} selected)
              </span>
            )}
          </span>
          <div className="flex items-center gap-2">
            {onCategoryCreated && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => setCategoryModalOpen(true)}
                className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 touch-target px-1"
              >
                + Add Category
              </button>
            )}
            {onSelectAllCategories && categories.length > 0 && (
              <button
                type="button"
                onClick={onSelectAllCategories}
                className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 touch-target px-1"
              >
                Select All
              </button>
            )}
            {onDeselectAllCategories && selectedCategoryIds.length > 0 && (
              <button
                type="button"
                onClick={onDeselectAllCategories}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 touch-target px-1"
              >
                Deselect All
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto p-2 border border-slate-200 rounded-md bg-slate-50">
          {categories.map((c) => {
            const isSelected = selectedCategoryIds.includes(c.id);
            return (
              <button
                type="button"
                key={c.id}
                disabled={disabled}
                onClick={() => onCategoryToggle(c.id)}
                aria-pressed={isSelected}
                className={`touch-target px-2.5 py-1 rounded text-xs font-medium transition ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {isSelected ? '✓ ' : ''}
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      <BrandModal
        isOpen={brandModalOpen}
        onClose={() => setBrandModalOpen(false)}
        onSuccess={(saved) => {
          if (saved) {
            onBrandCreated?.(saved);
            onBrandChange(saved.id);
          }
        }}
      />
      <CategoryModal
        categories={categories}
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        onSuccess={(saved) => {
          if (saved) {
            onCategoryCreated?.(saved);
            if (!selectedCategoryIds.includes(saved.id)) onCategoryToggle(saved.id);
          }
        }}
      />
    </div>
  );
}
