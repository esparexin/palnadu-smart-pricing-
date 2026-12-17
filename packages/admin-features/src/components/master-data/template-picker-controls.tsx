'use client';

import React, { useMemo, useState } from 'react';
import type { CategoryResponse, MasterAttributeDto, MasterUnitDto } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass } from '@palnadu/ui/form-field';
import {
  AttributeFormFields,
  EMPTY_ATTRIBUTE_DRAFT,
  toMasterAttributePayload,
  validateAttributeDraft,
  type AttributeDraft,
} from '../catalogue/attribute-form-fields';
import { buildCategoryTreeRows } from '../../lib/category-hierarchy';

export function TemplateAttributeAdder({
  attributes,
  usedAttributeIds,
  units,
  disabled,
  onAddExisting,
  onAttributeCreated,
}: {
  attributes: readonly MasterAttributeDto[];
  usedAttributeIds: ReadonlySet<string>;
  units: readonly MasterUnitDto[];
  disabled?: boolean;
  onAddExisting: (attr: MasterAttributeDto) => void;
  onAttributeCreated: (attr: MasterAttributeDto) => void;
}) {
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [creatingNew, setCreatingNew] = useState(false);
  const [attrDraft, setAttrDraft] = useState<AttributeDraft>(EMPTY_ATTRIBUTE_DRAFT);
  const [createError, setCreateError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const available = useMemo(() => {
    const q = search.trim().toLowerCase();
    return attributes.filter(
      (a) =>
        !usedAttributeIds.has(a.id) &&
        (!q || a.name.toLowerCase().includes(q) || a.slug.toLowerCase().includes(q)),
    );
  }, [attributes, usedAttributeIds, search]);

  const effectiveSelectedId =
    selectedId && available.some((a) => a.id === selectedId)
      ? selectedId
      : (available[0]?.id ?? '');

  const handleAddSelected = () => {
    const found = available.find((a) => a.id === effectiveSelectedId);
    if (!found) return;
    onAddExisting(found);
    setSelectedId('');
  };

  const handleCreateAttribute = async () => {
    const check = validateAttributeDraft(attrDraft, attributes);
    if (check.error) {
      setCreateError(check.error);
      return;
    }
    setBusy(true);
    setCreateError(null);
    try {
      const created = await apiClient.masterData.createAttribute(
        toMasterAttributePayload(attrDraft),
      );
      onAttributeCreated(created);
      onAddExisting(created);
      setAttrDraft(EMPTY_ATTRIBUTE_DRAFT);
      setCreatingNew(false);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create attribute');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700">Add Attribute Field</span>
        <button
          type="button"
          disabled={disabled || busy}
          onClick={() => {
            setCreatingNew((prev) => !prev);
            setCreateError(null);
          }}
          className="text-xs font-medium text-emerald-700 hover:underline"
        >
          {creatingNew ? 'Cancel New Attribute' : '+ New Master Attribute'}
        </button>
      </div>

      {!creatingNew ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
          <input
            type="search"
            disabled={disabled}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter attributes..."
            aria-label="Filter master attributes"
            className={`${fieldInputClass(false)} sm:col-span-4`}
          />
          <select
            disabled={disabled || available.length === 0}
            value={effectiveSelectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label="Select attribute to add"
            className={`${fieldInputClass(false)} sm:col-span-6`}
          >
            {available.length === 0 ? (
              <option value="">No matching unused attributes</option>
            ) : (
              available.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.valueType})
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            disabled={disabled || !effectiveSelectedId}
            onClick={handleAddSelected}
            className="touch-target rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50 sm:col-span-2"
          >
            + Add
          </button>
        </div>
      ) : (
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
          <AttributeFormFields
            idPrefix="tpl-new-attr"
            draft={attrDraft}
            onChange={(patch) => {
              setCreateError(null);
              setAttrDraft((prev) => ({ ...prev, ...patch }));
            }}
            units={units}
            availableAttributes={attributes}
            disabled={disabled || busy}
            autoFocus
            nameError={createError}
          />
          <div className="flex justify-end">
            <button
              type="button"
              disabled={disabled || busy}
              onClick={() => void handleCreateAttribute()}
              className="touch-target rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {busy ? 'Creating...' : 'Create & Add Field'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function TemplateCategoryPicker({
  categories,
  selectedIds,
  disabled,
  onToggle,
}: {
  categories: readonly CategoryResponse[];
  selectedIds: ReadonlySet<string>;
  disabled?: boolean;
  onToggle: (categoryId: string) => void;
}) {
  const rows = useMemo(() => buildCategoryTreeRows([...categories]), [categories]);

  if (rows.length === 0) {
    return <p className="text-xs text-slate-500">No categories available yet.</p>;
  }

  return (
    <div className="max-h-72 space-y-1 overflow-y-auto rounded-lg border border-slate-200 bg-white p-2">
      {rows.map(({ category, depth, parentName }) => {
        const checked = selectedIds.has(category.id);
        return (
          <label
            key={category.id}
            style={depth > 0 ? { paddingLeft: `${Math.min(depth, 4) * 16 + 8}px` } : undefined}
            className="flex min-h-[38px] cursor-pointer items-center justify-between gap-2 rounded px-2 py-1 text-sm hover:bg-slate-50"
          >
            <span className="flex items-center gap-2">
              <input
                type="checkbox"
                disabled={disabled}
                checked={checked}
                onChange={() => onToggle(category.id)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              <span className="font-medium text-slate-800">{category.name}</span>
              {parentName && <span className="text-xs text-slate-400">({parentName})</span>}
            </span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] capitalize text-slate-500">
              {category.scope}
            </span>
          </label>
        );
      })}
    </div>
  );
}
