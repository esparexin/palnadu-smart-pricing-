'use client';

import React from 'react';
import type { buildCategoryTreeRows } from '../../lib/category-hierarchy';

export function filterCategoryTreeRows(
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

export function SelectedCategoryChips({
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
          className="touch-target inline-flex max-w-full items-center gap-1 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accent-hover"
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

export function CategorySelectionList({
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
      {hasScopeFilter && (
        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>{showingAll ? 'Showing all categories' : 'Showing related categories'}</span>
          <button
            type="button"
            onClick={onToggleScope}
            className="font-medium text-emerald-700 hover:underline"
          >
            {showingAll ? 'Show related only' : 'Show all'}
          </button>
        </div>
      )}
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
                className={`touch-target flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs font-medium transition ${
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
                        ? 'border-accent bg-accent text-white'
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
                <span className="shrink-0 text-[11px] font-normal text-ink-muted">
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
