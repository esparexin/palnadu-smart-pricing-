import React from 'react';
import type { CategoryResponse, BrandResponse } from '@palnadu/contracts';

interface ProductFiltersProps {
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  selectedBrand: string;
  onBrandChange: (value: string) => void;
  categories: CategoryResponse[];
  brands: Pick<BrandResponse, 'id' | 'name' | 'slug'>[];
  onReset: () => void;
}

export function ProductFilters({
  categories,
  brands,
  selectedCategory,
  selectedBrand,
  onCategoryChange,
  onBrandChange,
  onReset,
}: ProductFiltersProps) {
  const filtered = Boolean(selectedBrand || (categories.length > 1 && selectedCategory));
  const control =
    'min-h-[44px] min-w-0 flex-1 truncate rounded-lg border border-slate-300 bg-white px-2 text-base text-slate-800 sm:text-sm';
  return (
    <div className="flex items-center gap-2 sm:max-w-xl">
      {categories.length > 1 && (
        <select
          aria-label="Category"
          className={control}
          value={selectedCategory}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      )}
      {categories.length === 1 && (
        <span className="min-w-0 flex-1 break-words font-semibold">{categories[0].name}</span>
      )}
      <select
        aria-label="Brand"
        className={control}
        value={selectedBrand}
        disabled={!brands.length}
        onChange={(e) => onBrandChange(e.target.value)}
      >
        <option value="">All brands</option>
        {brands.map((b) => (
          <option key={b.id} value={b.slug}>
            {b.name}
          </option>
        ))}
      </select>
      {filtered && (
        <button
          type="button"
          onClick={onReset}
          className="min-h-[44px] min-w-[44px] text-sm font-medium text-blue-700"
        >
          Reset
        </button>
      )}
    </div>
  );
}
