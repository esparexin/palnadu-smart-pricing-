'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { BrandResponse, CategoryResponse } from '@palnadu/contracts';
import { buildCategoryTreeRows } from '../../lib/category-hierarchy';
import { BrandComboboxField } from './brand-combobox-field';
import {
  CategorySelectionList,
  filterCategoryTreeRows,
  SelectedCategoryChips,
} from './category-selection-list';

export interface ProductClassificationSectionProps {
  brandId: string;
  onBrandChange: (brandId: string) => void;
  brands: BrandResponse[];
  onBrandCreated?: (brand: BrandResponse) => void;
  categories: CategoryResponse[];
  selectedCategoryIds: string[];
  relatedCategoryIds?: ReadonlySet<string> | null;
  deferEmptyList?: boolean;
  onCategoryToggle: (categoryId: string) => void;
  onCategoryCreated?: (category: CategoryResponse) => void;
  disabled?: boolean;
}

export function ProductClassificationSection({
  brandId,
  onBrandChange,
  brands,
  categories,
  selectedCategoryIds,
  relatedCategoryIds = null,
  deferEmptyList = false,
  onCategoryToggle,
  disabled = false,
}: ProductClassificationSectionProps) {
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showUnscoped, setShowUnscoped] = useState(false);
  const [catQuery, setCatQuery] = useState('');
  const isListOpen = showAllCategories || (!deferEmptyList && selectedCategoryIds.length === 0);
  const toggleLabel = isListOpen ? 'Done' : selectedCategoryIds.length > 0 ? 'Change' : 'Choose';
  const effectiveRelatedIds = showUnscoped ? null : relatedCategoryIds;

  useEffect(() => {
    setShowUnscoped(false);
  }, [relatedCategoryIds]);

  const treeRows = useMemo(() => buildCategoryTreeRows(categories), [categories]);
  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );
  const filteredRows = filterCategoryTreeRows(treeRows, catQuery, effectiveRelatedIds);
  const showToggle = selectedCategoryIds.length > 0 || deferEmptyList;

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <BrandComboboxField
        brandId={brandId}
        brands={brands}
        disabled={disabled}
        onBrandChange={onBrandChange}
      />

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium text-slate-700">
            Category
            {selectedCategoryIds.length > 1 && (
              <span className="ml-1.5 text-xs font-normal text-slate-500">
                ({selectedCategoryIds.length})
              </span>
            )}
          </span>
          {showToggle && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => setShowAllCategories((v) => !v)}
              className="inline-flex min-h-[44px] items-center px-2 text-xs font-medium text-accent hover:underline"
            >
              {toggleLabel}
            </button>
          )}
        </div>

        <SelectedCategoryChips
          selectedCategoryIds={selectedCategoryIds}
          categoryNameMap={categoryNameMap}
          disabled={disabled}
          onRemove={onCategoryToggle}
        />

        {isListOpen && (
          <CategorySelectionList
            categoriesCount={categories.length}
            filteredRows={filteredRows}
            selectedCategoryIds={selectedCategoryIds}
            hasScopeFilter={Boolean(relatedCategoryIds)}
            showingAll={showUnscoped}
            catQuery={catQuery}
            disabled={disabled}
            onToggleScope={() => setShowUnscoped((v) => !v)}
            onQueryChange={setCatQuery}
            onToggle={onCategoryToggle}
          />
        )}
      </div>
    </div>
  );
}
