'use client';

import React, { useMemo, useState } from 'react';
import { slugify, type BrandResponse, type CategoryResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { buildCategoryTreeRows } from '../../lib/category-hierarchy';

export interface ProductClassificationSectionProps {
  brandId: string;
  onBrandChange: (brandId: string) => void;
  brands: BrandResponse[];
  onBrandCreated?: (brand: BrandResponse) => void;
  categories: CategoryResponse[];
  selectedCategoryIds: string[];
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const created = await apiClient.catalogue.createBrand({
        name: trimmed,
        slug: slugify(trimmed),
      });
      onCreated(created);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add brand');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-1.5 space-y-1.5 rounded-md border border-emerald-200 bg-emerald-50/40 p-2">
      <div className="flex gap-1.5">
        <input
          type="text"
          disabled={disabled || busy}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Brand name (e.g. Hikvision)"
          aria-label="New brand name"
          className="touch-target min-w-0 flex-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-sm focus:border-emerald-500 focus:outline-none"
        />
        <button
          type="button"
          disabled={disabled || busy || !name.trim()}
          onClick={() => void submit()}
          className="touch-target rounded bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {busy ? '...' : 'Add'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="touch-target rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-600"
        >
          Cancel
        </button>
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const created = await apiClient.catalogue.createCategory({
        name: trimmed,
        slug: slugify(trimmed),
        parentId: parentId || null,
      });
      onCreated(created);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to add category');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-1.5 space-y-2 rounded-md border border-emerald-200 bg-emerald-50/40 p-2.5">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input
          type="text"
          disabled={disabled || busy}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Category or subcategory name"
          aria-label="New category name"
          className="touch-target rounded border border-slate-300 bg-white px-2.5 py-1 text-sm focus:border-emerald-500 focus:outline-none"
        />
        <select
          disabled={disabled || busy}
          value={parentId}
          onChange={(e) => setParentId(e.target.value)}
          aria-label="Parent category"
          className="touch-target rounded border border-slate-300 bg-white px-2.5 py-1 text-sm focus:border-emerald-500 focus:outline-none"
        >
          <option value="">Top-Level Category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              Under: {c.name}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
      <div className="flex justify-end gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="touch-target rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-600"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={disabled || busy || !name.trim()}
          onClick={() => void submit()}
          className="touch-target rounded bg-emerald-700 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {busy ? 'Adding...' : 'Add Category'}
        </button>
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
  onCategoryToggle,
  onCategoryCreated,
  disabled = false,
}: ProductClassificationSectionProps) {
  const [addingBrand, setAddingBrand] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);
  const [catQuery, setCatQuery] = useState('');

  const treeRows = useMemo(() => buildCategoryTreeRows(categories), [categories]);
  const categoryNameMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );
  const query = catQuery.trim().toLowerCase();
  const filteredRows = treeRows.filter(
    ({ category }) =>
      !query ||
      category.name.toLowerCase().includes(query) ||
      category.slug.toLowerCase().includes(query),
  );

  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="p-brand" className="block font-medium text-slate-700 text-xs">
            Brand
          </label>
          {onBrandCreated && !addingBrand && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => setAddingBrand(true)}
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
          className="touch-target mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
        >
          <option value="">No Brand</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
        {addingBrand && onBrandCreated && (
          <InlineQuickAddBrand
            disabled={disabled}
            onCancel={() => setAddingBrand(false)}
            onCreated={(saved) => {
              onBrandCreated(saved);
              onBrandChange(saved.id);
              setAddingBrand(false);
            }}
          />
        )}
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-slate-700 text-xs">
            Category / Subcategory
            {selectedCategoryIds.length > 0 && (
              <span className="ml-1 font-normal text-slate-500">
                ({selectedCategoryIds.length} selected)
              </span>
            )}
          </span>
          {onCategoryCreated && !addingCategory && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => setAddingCategory(true)}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              + Add Category
            </button>
          )}
        </div>

        {selectedCategoryIds.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {selectedCategoryIds.map((id) => (
              <button
                key={id}
                type="button"
                disabled={disabled}
                onClick={() => onCategoryToggle(id)}
                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
              >
                <span>{categoryNameMap.get(id) ?? 'Category'}</span>
                <span aria-hidden="true">×</span>
              </button>
            ))}
          </div>
        )}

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

        <div className="mt-1.5 rounded-md border border-slate-200 bg-slate-50/70 p-2 space-y-1.5">
          {categories.length > 6 && (
            <input
              type="search"
              disabled={disabled}
              value={catQuery}
              onChange={(e) => setCatQuery(e.target.value)}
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
                    onClick={() => onCategoryToggle(c.id)}
                    aria-pressed={isSelected}
                    style={depth > 0 ? { paddingLeft: `${depth * 14 + 10}px` } : undefined}
                    className={`flex w-full items-center justify-between rounded px-2.5 py-1.5 text-left text-xs font-medium transition ${
                      isSelected
                        ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-400'
                        : 'bg-white text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">
                      {depth > 0 ? '↳ ' : ''}
                      {c.name}
                    </span>
                    {isSelected && (
                      <span className="ml-2 shrink-0 text-emerald-700 font-semibold">✓</span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
