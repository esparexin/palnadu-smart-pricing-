'use client';

import React from 'react';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { CategoryAttributeRow } from './category-attribute-rows';
import type { useCategoryAttributesState } from './use-category-attributes';

export function CategoryAttributeSearchBar({
  hasAttributes,
  search,
  addingNew,
  onSearchChange,
  onAddNew,
}: {
  hasAttributes: boolean;
  search: string;
  addingNew: boolean;
  onSearchChange: (val: string) => void;
  onAddNew: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      {hasAttributes ? (
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search reusable attributes..."
          aria-label="Search attributes"
          className={fieldInputClass(false, 'emerald', 'sm:flex-1')}
        />
      ) : (
        <p className="text-sm text-slate-600">
          No reusable attributes yet. Create one to assign fields.
        </p>
      )}
      {!addingNew && (
        <button
          type="button"
          onClick={onAddNew}
          className="min-h-11 shrink-0 rounded-lg border border-emerald-600 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
        >
          + New Attribute
        </button>
      )}
    </div>
  );
}

export function CategoryAttributeListSection({
  loading,
  totalCount,
  visibleAttributes,
  selectedCount,
  mapped,
  inheritedIds,
  onToggleAttr,
  onToggleRequired,
}: {
  loading: boolean;
  totalCount: number;
  visibleAttributes: ReturnType<typeof useCategoryAttributesState>['attributes'];
  selectedCount: number;
  mapped: ReturnType<typeof useCategoryAttributesState>['mapped'];
  inheritedIds: Set<string>;
  onToggleAttr: (id: string) => void;
  onToggleRequired: (id: string) => void;
}) {
  if (loading) return <p className="py-3 text-sm text-slate-500">Loading attributes...</p>;
  if (totalCount > 0 && visibleAttributes.length === 0) {
    return <p className="py-3 text-sm text-slate-500">No attributes matched your search.</p>;
  }
  if (visibleAttributes.length === 0) return null;
  return (
    <div className="space-y-1.5">
      {selectedCount > 0 && (
        <p className="text-xs font-medium text-slate-500">
          {selectedCount} field{selectedCount === 1 ? '' : 's'} assigned
        </p>
      )}
      {visibleAttributes.map((attr) => {
        const row = mapped.get(attr.id);
        return (
          <CategoryAttributeRow
            key={attr.id}
            attr={attr}
            selected={Boolean(row?.selected)}
            isRequired={Boolean(row?.isRequired)}
            isInherited={inheritedIds.has(attr.id)}
            onToggleSelected={() => onToggleAttr(attr.id)}
            onToggleRequired={() => onToggleRequired(attr.id)}
          />
        );
      })}
    </div>
  );
}
