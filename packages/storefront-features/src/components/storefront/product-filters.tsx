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
    'min-h-[44px] min-w-0 flex-1 truncate rounded-lg border border-line bg-surface-card px-2.5 text-sm text-ink focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent-focus sm:w-44 sm:flex-none';

  return (
    <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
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
        <span className="min-w-0 flex-1 break-words text-sm font-semibold text-slate-800">
          {categories[0].name}
        </span>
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
          className="inline-flex min-h-[44px] shrink-0 items-center px-2 text-sm font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus rounded-md"
        >
          Reset
        </button>
      )}
    </div>
  );
}
