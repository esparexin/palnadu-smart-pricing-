'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { BrandResponse, CategoryResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { buildCategoryTreeRows } from '../../lib/category-hierarchy';
import { focusNextFormField } from '../../lib/form-auto-advance';
import { InlineQuickAddCard } from './inline-quick-add-card';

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

function InlineQuickAddBrand({
  disabled,
  onCreated,
  onCancel,
}: {
  disabled: boolean;
  onCreated: (brand: BrandResponse) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  return (
    <InlineQuickAddCard
      layout="row"
      disabled={disabled}
      canSubmit={Boolean(name.trim())}
      slugValue={name}
      invalidSlugMessage="Brand name must include letters or numbers."
      fallbackError="Unable to add brand"
      onCancel={onCancel}
      onSubmit={async (slug) =>
        onCreated(await apiClient.catalogue.createBrand({ name: name.trim(), slug }))
      }
    >
      {(busy) => (
        <input
          type="text"
          disabled={disabled || busy}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Brand name (e.g. Hikvision)"
          aria-label="New brand name"
          className={fieldInputClass(false, 'emerald', 'bg-white sm:flex-1')}
        />
      )}
    </InlineQuickAddCard>
  );
}

function InlineQuickAddCategory({
  categories,
  defaultParentId,
  disabled,
  onCreated,
  onCancel,
}: {
  categories: CategoryResponse[];
  defaultParentId?: string;
  disabled: boolean;
  onCreated: (cat: CategoryResponse) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState(defaultParentId ?? '');
  return (
    <InlineQuickAddCard
      disabled={disabled}
      canSubmit={Boolean(name.trim())}
      submitLabel="Add Category"
      submittingLabel="Adding..."
      slugValue={name}
      invalidSlugMessage="Category name must include letters or numbers."
      fallbackError="Unable to add category"
      onCancel={onCancel}
      onSubmit={async (slug) =>
        onCreated(
          await apiClient.catalogue.createCategory({
            name: name.trim(),
            slug,
            parentId: parentId || null,
          }),
        )
      }
    >
      {(busy) => (
        <>
          <input
            type="text"
            disabled={disabled || busy}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Category or subcategory name"
            aria-label="New category name"
            className={fieldInputClass(false, 'emerald', 'bg-white')}
          />
          <select
            disabled={disabled || busy}
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            aria-label="Parent category"
            className={fieldInputClass(false, 'emerald', 'bg-white')}
          >
            <option value="">Top-Level Category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                Under: {c.name}
              </option>
            ))}
          </select>
        </>
      )}
    </InlineQuickAddCard>
  );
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
          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
        >
          <span>{categoryNameMap.get(id) ?? 'Category'}</span>
          <span aria-hidden="true">×</span>
        </button>
      ))}
    </div>
  );
}

function BrandFieldBlock({
  brandId,
  brands,
  disabled,
  canCreate,
  addingBrand,
  onStartAdd,
  onCancelAdd,
  onBrandChange,
  onBrandCreated,
}: {
  brandId: string;
  brands: BrandResponse[];
  disabled: boolean;
  canCreate: boolean;
  addingBrand: boolean;
  onStartAdd: () => void;
  onCancelAdd: () => void;
  onBrandChange: (id: string) => void;
  onBrandCreated?: (b: BrandResponse) => void;
}) {
  const selectedName = useMemo(
    () => brands.find((b) => b.id === brandId)?.name ?? '',
    [brands, brandId],
  );
  const [brandQuery, setBrandQuery] = useState(selectedName);

  useEffect(() => {
    setBrandQuery(selectedName);
  }, [selectedName]);

  const handleBrandInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setBrandQuery(val);
    const trimmed = val.trim();
    if (!trimmed) {
      if (brandId) onBrandChange('');
      return;
    }
    const match = brands.find((b) => b.name.toLowerCase() === trimmed.toLowerCase());
    if (match) {
      onBrandChange(match.id);
      focusNextFormField(e.currentTarget);
    }
  };

  return (
    <div>
      <FormField
        id="p-brand"
        label="Brand"
        rightAction={
          canCreate &&
          !addingBrand && (
            <button
              type="button"
              disabled={disabled}
              onClick={onStartAdd}
              className="inline-flex min-h-[36px] items-center rounded-md px-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
            >
              + Add Brand
            </button>
          )
        }
      >
        {(controlProps) => (
          <>
            <input
              {...controlProps}
              type="text"
              list="p-brand-options"
              disabled={disabled}
              value={brandQuery}
              onChange={handleBrandInput}
              onBlur={() => setBrandQuery(selectedName)}
              placeholder="Type or select brand..."
              className={fieldInputClass(false)}
            />
            <datalist id="p-brand-options">
              {brands.map((b) => (
                <option key={b.id} value={b.name} />
              ))}
            </datalist>
          </>
        )}
      </FormField>
      {addingBrand && onBrandCreated && (
        <InlineQuickAddBrand
          disabled={disabled}
          onCancel={onCancelAdd}
          onCreated={(saved) => {
            onBrandCreated(saved);
            onBrandChange(saved.id);
            onCancelAdd();
          }}
        />
      )}
    </div>
  );
}

interface CategorySectionHeaderProps {
  selectedCount: number;
  showToggle: boolean;
  toggleLabel: string;
  canCreate: boolean;
  addingCategory: boolean;
  disabled: boolean;
  onToggleList: () => void;
  onStartAdd: () => void;
}

function CategorySectionHeader({
  selectedCount,
  showToggle,
  toggleLabel,
  canCreate,
  addingCategory,
  disabled,
  onToggleList,
  onStartAdd,
}: CategorySectionHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="text-sm font-medium text-slate-700">
        Category
        {selectedCount > 1 && (
          <span className="ml-1.5 text-xs font-normal text-slate-500">({selectedCount})</span>
        )}
      </span>
      <div className="flex items-center gap-1">
        {showToggle && (
          <button
            type="button"
            disabled={disabled}
            onClick={onToggleList}
            className="inline-flex min-h-[36px] items-center rounded-md px-2 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            {toggleLabel}
          </button>
        )}
        {canCreate && !addingCategory && (
          <button
            type="button"
            disabled={disabled}
            onClick={onStartAdd}
            className="inline-flex min-h-[36px] items-center rounded-md px-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
          >
            + Add Category
          </button>
        )}
      </div>
    </div>
  );
}

export function ProductClassificationSection({
  brandId,
  onBrandChange,
  brands,
  onBrandCreated,
  categories,
  selectedCategoryIds,
  relatedCategoryIds = null,
  deferEmptyList = false,
  onCategoryToggle,
  onCategoryCreated,
  disabled = false,
}: ProductClassificationSectionProps) {
  const [addingBrand, setAddingBrand] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);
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
        canCreate={Boolean(onBrandCreated)}
        addingBrand={addingBrand}
        onStartAdd={() => setAddingBrand(true)}
        onCancelAdd={() => setAddingBrand(false)}
        onBrandChange={onBrandChange}
        onBrandCreated={onBrandCreated}
      />

      <div>
        <CategorySectionHeader
          selectedCount={selectedCategoryIds.length}
          showToggle={selectedCategoryIds.length > 0 || deferEmptyList}
          toggleLabel={toggleLabel}
          canCreate={Boolean(onCategoryCreated)}
          addingCategory={addingCategory}
          disabled={disabled}
          onToggleList={() => setShowAllCategories((v) => !v)}
          onStartAdd={() => setAddingCategory(true)}
        />

        <SelectedCategoryChips
          selectedCategoryIds={selectedCategoryIds}
          categoryNameMap={categoryNameMap}
          disabled={disabled}
          onRemove={onCategoryToggle}
        />

        {addingCategory && onCategoryCreated && (
          <InlineQuickAddCategory
            categories={categories}
            defaultParentId={selectedCategoryIds[0]}
            disabled={disabled}
            onCancel={() => setAddingCategory(false)}
            onCreated={(saved) => {
              onCategoryCreated(saved);
              if (!selectedCategoryIds.includes(saved.id)) onCategoryToggle(saved.id);
              setAddingCategory(false);
            }}
          />
        )}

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
