import React from 'react';
import type { CategoryResponse } from '@palnadu/contracts';
import { CategoryIcon } from '../components/storefront/category-icon';
import { BrandLogo } from '../components/storefront/brand-logo';
interface CategorySelectorProps {
  categories: CategoryResponse[];
  selectedCategory: string;
  onSelectCategory: (slug: string) => void;
  onClearCategory: () => void;
}

export function CategorySelector({
  categories,
  selectedCategory,
  onSelectCategory,
  onClearCategory,
}: CategorySelectorProps) {
  if (categories.length <= 1) return null;

  return (
    <section aria-labelledby="categories-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2
          id="categories-heading"
          className="text-xs font-bold uppercase tracking-wider text-slate-500"
        >
          Categories
        </h2>
        {selectedCategory && (
          <button
            type="button"
            onClick={onClearCategory}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 min-h-[44px] flex items-center"
          >
            View All Categories
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 sm:gap-3">
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.slug;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(isSelected ? '' : cat.slug)}
              aria-pressed={isSelected}
              className={`flex min-h-[64px] flex-col items-center justify-center rounded-xl border p-3 text-center transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                isSelected
                  ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-sm ring-2 ring-blue-600/30'
                  : 'border-slate-200 bg-white text-slate-700 shadow-sm hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <CategoryIcon
                name={cat.name}
                slug={cat.slug}
                className={`h-5 w-5 ${isSelected ? 'text-blue-600' : 'text-slate-500'}`}
              />
              <span className="mt-1.5 text-xs font-semibold leading-tight line-clamp-1">
                {cat.name}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface BrandSelectorProps {
  brands: Array<{ id: string; name: string; slug: string }>;
  selectedBrand: string;
  onSelectBrand: (slug: string) => void;
}

export function BrandSelector({ brands, selectedBrand, onSelectBrand }: BrandSelectorProps) {
  if (brands.length === 0) return null;

  return (
    <section aria-labelledby="brands-heading" className="space-y-2">
      <h3 id="brands-heading" className="text-xs font-bold uppercase tracking-wider text-slate-500">
        Filter by Brand
      </h3>
      <div className="flex flex-wrap gap-2 items-center">
        <button
          type="button"
          onClick={() => onSelectBrand('')}
          className={`min-h-[44px] rounded-lg px-3.5 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
            !selectedBrand
              ? 'bg-slate-900 text-white'
              : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
          }`}
        >
          All Brands
        </button>
        {brands.map((b) => {
          const isSelected = selectedBrand === b.slug;
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBrand(isSelected ? '' : b.slug)}
              aria-pressed={isSelected}
              className={`min-h-[44px] inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                isSelected
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <BrandLogo
                slug={b.slug}
                name={b.name}
                className={`h-4 w-auto max-w-[80px] object-contain ${isSelected ? 'brightness-0 invert' : ''}`}
                fallbackClassName="hidden"
              />
              <span>{b.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface ActiveFiltersProps {
  search: string;
  selectedBrand: string;
  selectedCategory: string;
  singleCategoryMode: boolean;
  categoryName?: string;
  brandName?: string;
  onClearSearch: () => void;
  onClearCategory: () => void;
  onClearBrand: () => void;
  onResetAll: () => void;
}

export function ActiveFilters({
  search,
  selectedBrand,
  selectedCategory,
  singleCategoryMode,
  categoryName,
  brandName,
  onClearSearch,
  onClearCategory,
  onClearBrand,
  onResetAll,
}: ActiveFiltersProps) {
  const showCategory = Boolean(selectedCategory && !singleCategoryMode && categoryName);
  const showBrand = Boolean(selectedBrand);
  const showSearch = Boolean(search);

  if (!showSearch && !showBrand && !showCategory) return null;

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 pt-1">
      <span className="font-semibold text-slate-500">Active filters:</span>
      {showSearch && (
        <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-blue-700 font-medium border border-blue-200">
          Search: &ldquo;{search}&rdquo;
          <button
            type="button"
            onClick={onClearSearch}
            className="hover:text-blue-900 p-0.5"
            aria-label="Clear search"
          >
            &times;
          </button>
        </span>
      )}
      {showCategory && (
        <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-blue-700 font-medium border border-blue-200">
          Category: {categoryName}
          <button
            type="button"
            onClick={onClearCategory}
            className="hover:text-blue-900 p-0.5"
            aria-label="Clear category"
          >
            &times;
          </button>
        </span>
      )}
      {showBrand && (
        <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-blue-700 font-medium border border-blue-200">
          Brand: {brandName || selectedBrand}
          <button
            type="button"
            onClick={onClearBrand}
            className="hover:text-blue-900 p-0.5"
            aria-label="Clear brand"
          >
            &times;
          </button>
        </span>
      )}
      <button
        type="button"
        onClick={onResetAll}
        className="text-xs font-semibold text-red-600 hover:text-red-700 ml-1 underline min-h-[44px] flex items-center"
      >
        Clear All
      </button>
    </div>
  );
}
