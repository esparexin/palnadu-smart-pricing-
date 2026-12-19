'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { BrandResponse, CategoryResponse } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { buildCategoryTreeRows } from '../../lib/category-hierarchy';
import { focusNextFormField } from '../../lib/form-auto-advance';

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

function CategoryScopeToggle({
  hasScopeFilter,
  showingAll,
  onToggle,
}: {
  hasScopeFilter: boolean;
  showingAll: boolean;
  onToggle: () => void;
}) {
  if (!hasScopeFilter) return null;
  return (
    <div className="flex items-center justify-between text-[11px] text-slate-500">
      <span>{showingAll ? 'Showing all categories' : 'Showing related categories'}</span>
      <button
        type="button"
        onClick={onToggle}
        className="font-medium text-emerald-700 hover:underline"
      >
        {showingAll ? 'Show related only' : 'Show all'}
      </button>
    </div>
  );
}

function CategorySelectionList({
  categoriesCount,
  filteredRows,
  selectedCategoryIds,
  hasScopeFilter,
  showingAll,
  catQuery,
  disabled,
  onToggleScope,
  onQueryChange,
  onToggle,
}: {
  categoriesCount: number;
  filteredRows: ReturnType<typeof buildCategoryTreeRows>;
  selectedCategoryIds: string[];
  hasScopeFilter: boolean;
  showingAll: boolean;
  catQuery: string;
  disabled: boolean;
  onToggleScope: () => void;
  onQueryChange: (q: string) => void;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="mt-1.5 space-y-1.5 rounded-md border border-slate-200 bg-slate-50/70 p-2">
      <CategoryScopeToggle
        hasScopeFilter={hasScopeFilter}
        showingAll={showingAll}
        onToggle={onToggleScope}
      />
      {categoriesCount > 6 && (
        <input
          type="search"
          disabled={disabled}
          value={catQuery}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Filter categories..."
          aria-label="Filter categories"
          className="w-full rounded border border-slate-300 bg-white px-2.5 py-1 text-xs focus:border-emerald-500 focus:outline-none"
        />
      )}
      <div className="max-h-36 space-y-1 overflow-y-auto">
        {filteredRows.length === 0 ? (
          <p className="px-1 py-1 text-xs text-slate-500">No categories found.</p>
        ) : (
          filteredRows.map(({ category: c, depth }) => {
            const isSelected = selectedCategoryIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                disabled={disabled}
                onClick={() => onToggle(c.id)}
                aria-pressed={isSelected}
                style={depth > 0 ? { paddingLeft: `${depth * 14 + 10}px` } : undefined}
                className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition ${
                  isSelected
                    ? 'bg-emerald-50 text-emerald-950 ring-1 ring-emerald-400'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200/80 hover:bg-slate-100'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold ${
                      isSelected
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-transparent'
                    }`}
                  >
                    ✓
                  </span>
                  <span className="truncate">
                    {depth > 0 ? '↳ ' : ''}
                    {c.name}
                  </span>
                </span>
                <span className="shrink-0 text-[11px] font-normal text-slate-400">
                  {isSelected ? 'Selected' : 'Select'}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}

function filterCategoryTreeRows(
  rows: ReturnType<typeof buildCategoryTreeRows>,
  rawQuery: string,
  relatedCategoryIds?: ReadonlySet<string> | null,
) {
  const query = rawQuery.trim().toLowerCase();
  const base = relatedCategoryIds
    ? rows.filter((r) => relatedCategoryIds.has(r.category.id))
    : rows;
  if (!query) return base;
  return base.filter(
    ({ category }) =>
      category.name.toLowerCase().includes(query) || category.slug.toLowerCase().includes(query),
  );
}

function SelectedCategoryChips({
  selectedCategoryIds,
  categoryNameMap,
  disabled,
  onRemove,
}: {
  selectedCategoryIds: readonly string[];
  categoryNameMap: ReadonlyMap<string, string>;
  disabled: boolean;
  onRemove: (id: string) => void;
}) {
  if (selectedCategoryIds.length === 0) return null;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {selectedCategoryIds.map((id) => (
        <button
          key={id}
          type="button"
          disabled={disabled}
          onClick={() => onRemove(id)}
          className="inline-flex max-w-full items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
        >
          <span className="truncate">{categoryNameMap.get(id) ?? 'Category'}</span>
          <span aria-hidden="true" className="shrink-0">
            ×
          </span>
        </button>
      ))}
    </div>
  );
}

function BrandDropdownList({
  brands,
  selectedBrandId,
  onSelect,
  onClear,
}: {
  brands: readonly BrandResponse[];
  selectedBrandId: string;
  onSelect: (brand: BrandResponse) => void;
  onClear: () => void;
}) {
  return (
    <ul
      id="p-brand-listbox"
      role="listbox"
      className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg"
    >
      {selectedBrandId && (
        <li role="option" aria-selected={false}>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              onClear();
            }}
            className="flex w-full items-center px-3 py-2 text-left text-xs font-medium text-slate-500 hover:bg-slate-50"
          >
            Clear brand (No Brand)
          </button>
        </li>
      )}
      {brands.length === 0 ? (
        <li className="px-3 py-2 text-xs text-slate-500">No matching brands.</li>
      ) : (
        brands.map((b) => {
          const active = b.id === selectedBrandId;
          return (
            <li key={b.id} role="option" aria-selected={active}>
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelect(b);
                }}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm ${
                  active
                    ? 'bg-emerald-50 font-semibold text-emerald-800'
                    : 'text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span className="truncate">{b.name}</span>
                {active && <span className="text-xs text-emerald-600">✓</span>}
              </button>
            </li>
          );
        })
      )}
    </ul>
  );
}

function BrandFieldBlock({
  brandId,
  brands,
  disabled,
  onBrandChange,
}: {
  brandId: string;
  brands: BrandResponse[];
  disabled: boolean;
  onBrandChange: (id: string) => void;
}) {
  const selectedName = useMemo(
    () => brands.find((b) => b.id === brandId)?.name ?? '',
    [brands, brandId],
  );
  const [brandQuery, setBrandQuery] = useState(selectedName);
  const [isOpen, setIsOpen] = useState(false);
  const [isFiltering, setIsFiltering] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setBrandQuery(selectedName);
    setIsFiltering(false);
  }, [selectedName]);

  const visibleBrands = useMemo(() => {
    const q = brandQuery.trim().toLowerCase();
    if (!isFiltering || !q) return brands;
    return brands.filter((b) => b.name.toLowerCase().includes(q));
  }, [brands, brandQuery, isFiltering]);

  const selectBrand = (brand: BrandResponse) => {
    setBrandQuery(brand.name);
    setIsFiltering(false);
    setIsOpen(false);
    onBrandChange(brand.id);
    focusNextFormField(inputRef.current);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setBrandQuery(val);
    setIsFiltering(true);
    setIsOpen(true);
    if (!val.trim() && brandId) onBrandChange('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsOpen(false);
      setBrandQuery(selectedName);
      setIsFiltering(false);
      return;
    }
    if (e.key === 'ArrowDown') {
      setIsOpen(true);
      return;
    }
    if (e.key === 'Enter' && isOpen && visibleBrands[0]) {
      e.preventDefault();
      selectBrand(visibleBrands[0]);
    }
  };

  return (
    <FormField id="p-brand" label="Brand">
      {(controlProps) => (
        <div className="relative">
          <input
            {...controlProps}
            ref={inputRef}
            type="text"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={isOpen}
            aria-controls="p-brand-listbox"
            disabled={disabled}
            value={brandQuery}
            onFocus={() => {
              setIsOpen(true);
              setIsFiltering(false);
            }}
            onClick={() => {
              setIsOpen(true);
              setIsFiltering(false);
            }}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              setIsOpen(false);
              setIsFiltering(false);
              setBrandQuery(selectedName);
            }}
            placeholder="Select or type brand..."
            className={fieldInputClass(false, 'emerald', 'pr-9')}
          />
          <button
            type="button"
            tabIndex={-1}
            disabled={disabled}
            aria-label="Show brands"
            onMouseDown={(e) => {
              e.preventDefault();
              if (disabled) return;
              setIsOpen((prev) => !prev);
              setIsFiltering(false);
              inputRef.current?.focus();
            }}
            className="absolute inset-y-0 right-0 flex w-9 items-center justify-center text-slate-400 hover:text-slate-700"
          >
            ▾
          </button>
          {isOpen && !disabled && (
            <BrandDropdownList
              brands={visibleBrands}
              selectedBrandId={brandId}
              onSelect={selectBrand}
              onClear={() => {
                setBrandQuery('');
                setIsFiltering(false);
                setIsOpen(false);
                onBrandChange('');
              }}
            />
          )}
        </div>
      )}
    </FormField>
  );
}

interface CategorySectionHeaderProps {
  selectedCount: number;
  showToggle: boolean;
  toggleLabel: string;
  disabled: boolean;
  onToggleList: () => void;
}

function CategorySectionHeader({
  selectedCount,
  showToggle,
  toggleLabel,
  disabled,
  onToggleList,
}: CategorySectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm font-medium text-slate-700">
        Category
        {selectedCount > 1 && (
          <span className="ml-1.5 text-xs font-normal text-slate-500">({selectedCount})</span>
        )}
      </span>
      {showToggle && (
        <button
          type="button"
          disabled={disabled}
          onClick={onToggleList}
          className="text-xs font-medium text-emerald-700 hover:underline"
        >
          {toggleLabel}
        </button>
      )}
    </div>
  );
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

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <BrandFieldBlock
        brandId={brandId}
        brands={brands}
        disabled={disabled}
        onBrandChange={onBrandChange}
      />

      <div>
        <CategorySectionHeader
          selectedCount={selectedCategoryIds.length}
          showToggle={selectedCategoryIds.length > 0 || deferEmptyList}
          toggleLabel={toggleLabel}
          disabled={disabled}
          onToggleList={() => setShowAllCategories((v) => !v)}
        />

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
