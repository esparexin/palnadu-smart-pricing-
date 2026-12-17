'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  slugify,
  type CategoryAttributeDto,
  type CategoryResponse,
  type MasterAttributeDto,
  type MasterAttributeValueType,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import {
  collectCategoryBranchIds,
  resolveInheritedCategoryAttributes,
} from '../../lib/category-hierarchy';
import { isConditionalRuleSatisfied } from '../../lib/dynamic-specs';
import { DynamicSpecField } from './dynamic-spec-field';

function InlineAttributePicker({
  existingSlugs,
  disabled,
  onAttach,
  onClose,
}: {
  existingSlugs: Set<string>;
  disabled: boolean;
  onAttach: (attr: MasterAttributeDto) => Promise<void>;
  onClose: () => void;
}) {
  const [allAttrs, setAllAttrs] = useState<MasterAttributeDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<MasterAttributeValueType>('text');
  const [newOptions, setNewOptions] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void apiClient.masterData
      .listAttributes({ limit: 100 })
      .then((res) => {
        if (active) setAllAttrs(res.items);
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load attributes');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectExisting = async (attr: MasterAttributeDto) => {
    setBusy(true);
    setError(null);
    try {
      await onAttach(attr);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to attach attribute');
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async () => {
    const trimmed = newName.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setError(null);
    try {
      const parsedOpts = newOptions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((label) => ({ value: slugify(label) || label.toLowerCase(), label }));
      const created = await apiClient.masterData.createAttribute({
        name: trimmed,
        slug: slugify(trimmed),
        valueType: newType,
        unitId: null,
        allowMultiple: newType === 'multi_select',
        options: newType === 'select' || newType === 'multi_select' ? parsedOpts : [],
      });
      await onAttach(created);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to create attribute');
    } finally {
      setBusy(false);
    }
  };

  const q = search.trim().toLowerCase();
  const available = allAttrs.filter(
    (a) =>
      !existingSlugs.has(a.slug) &&
      (!q || a.name.toLowerCase().includes(q) || a.slug.toLowerCase().includes(q)),
  );

  return (
    <div className="space-y-2.5 rounded-lg border border-emerald-200 bg-emerald-50/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-800">
          {creating ? 'New Attribute' : 'Reuse Existing Attribute'}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => setCreating((v) => !v)}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            {creating ? 'Pick Existing' : '+ Create New'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="text-xs text-slate-500 hover:text-slate-700"
          >
            Close
          </button>
        </div>
      </div>

      {error && <p className="text-xs text-red-700">{error}</p>}

      {creating ? (
        <div className="space-y-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <input
              type="text"
              disabled={disabled || busy}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Field name (e.g. Resolution)"
              aria-label="New attribute name"
              className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-500 focus:outline-none sm:col-span-2"
            />
            <select
              disabled={disabled || busy}
              value={newType}
              onChange={(e) => setNewType(e.target.value as MasterAttributeValueType)}
              aria-label="New attribute type"
              className="rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
            >
              <option value="text">Text</option>
              <option value="number">Number</option>
              <option value="boolean">Yes / No</option>
              <option value="select">Single Select</option>
              <option value="multi_select">Multi Select</option>
            </select>
          </div>
          {(newType === 'select' || newType === 'multi_select') && (
            <input
              type="text"
              disabled={disabled || busy}
              value={newOptions}
              onChange={(e) => setNewOptions(e.target.value)}
              placeholder="Options comma separated (e.g. 2MP, 4MP, 8MP)"
              aria-label="Attribute options"
              className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
            />
          )}
          <div className="flex justify-end">
            <button
              type="button"
              disabled={disabled || busy || !newName.trim()}
              onClick={() => void handleCreate()}
              className="rounded bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {busy ? 'Adding...' : 'Create & Attach'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="search"
            disabled={busy}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search attributes..."
            aria-label="Search existing attributes"
            className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
          />
          {loading ? (
            <p className="text-xs text-slate-500">Loading...</p>
          ) : available.length === 0 ? (
            <p className="text-xs text-slate-500">
              No matching attributes. Click + Create New above.
            </p>
          ) : (
            <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
              {available.map((attr) => (
                <button
                  key={attr.id}
                  type="button"
                  disabled={disabled || busy}
                  onClick={() => void handleSelectExisting(attr)}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:bg-emerald-50"
                >
                  + {attr.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ProductSpecsSection({
  selectedCategoryIds,
  categories,
  units,
  specifications,
  onChange,
  onAttributesLoaded,
  disabled = false,
}: {
  selectedCategoryIds: string[];
  categories: CategoryResponse[];
  units: MasterUnitDto[];
  specifications: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  onAttributesLoaded?: (attrs: CategoryAttributeDto[]) => void;
  disabled?: boolean;
}) {
  const cacheRef = useRef(new Map<string, CategoryAttributeDto[]>());
  const [mergedAttrs, setMergedAttrs] = useState<CategoryAttributeDto[]>([]);
  const [extraAttrs, setExtraAttrs] = useState<CategoryAttributeDto[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customKey, setCustomKey] = useState('');
  const [customVal, setCustomVal] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      const branchIds = collectCategoryBranchIds(selectedCategoryIds, categories);
      const missing = branchIds.filter((id) => !cacheRef.current.has(id));
      await Promise.all(
        missing.map(async (id) => {
          const res = await apiClient.masterData.getCategoryAttributes(id);
          cacheRef.current.set(id, res.items);
        }),
      );
      if (!active) return;
      const merged = resolveInheritedCategoryAttributes(
        selectedCategoryIds,
        categories,
        cacheRef.current,
        extraAttrs,
      );
      setMergedAttrs(merged);
      onAttributesLoaded?.(merged);
    };
    void load();
    return () => {
      active = false;
    };
  }, [selectedCategoryIds, categories, extraAttrs, onAttributesLoaded]);

  const unitMap = new Map(units.map((u) => [u.id, u.symbol]));
  const attrSlugs = new Set(mergedAttrs.map((a) => a.attribute.slug));
  const customEntries = Object.entries(specifications).filter(([k]) => !attrSlugs.has(k));
  const visibleAttrs = mergedAttrs.filter((entry) =>
    isConditionalRuleSatisfied(entry.attribute.conditionalRule, specifications),
  );

  const handleAttachAttribute = async (attr: MasterAttributeDto) => {
    const primaryCat = categories.find(
      (c) => selectedCategoryIds.includes(c.id) && c.scope !== 'global',
    );
    if (primaryCat) {
      const existing = cacheRef.current.get(primaryCat.id) ?? [];
      if (!existing.some((e) => e.attributeId === attr.id)) {
        const res = await apiClient.masterData.setCategoryAttributes(primaryCat.id, [
          ...existing.map((e) => ({
            attributeId: e.attributeId,
            isRequired: e.isRequired,
            sortOrder: e.sortOrder,
          })),
          { attributeId: attr.id, isRequired: false, sortOrder: existing.length },
        ]);
        cacheRef.current.set(primaryCat.id, res.items);
      }
    }
    setExtraAttrs((prev) =>
      prev.some((p) => p.attributeId === attr.id)
        ? prev
        : [...prev, { attributeId: attr.id, isRequired: false, sortOrder: 99, attribute: attr }],
    );
  };

  const addCustomSpec = () => {
    const k = customKey.trim();
    if (!k) return;
    onChange({ ...specifications, [k]: customVal.trim() });
    setCustomKey('');
    setCustomVal('');
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-slate-700 text-xs">
          Category Specifications{visibleAttrs.length > 0 ? ` (${visibleAttrs.length})` : ''}
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setPickerOpen((v) => !v)}
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 disabled:opacity-50"
        >
          {pickerOpen ? 'Cancel' : '+ Add Field'}
        </button>
      </div>

      {pickerOpen && (
        <InlineAttributePicker
          existingSlugs={attrSlugs}
          disabled={disabled}
          onAttach={handleAttachAttribute}
          onClose={() => setPickerOpen(false)}
        />
      )}

      {visibleAttrs.length === 0 ? (
        <p className="text-xs text-slate-500">
          {selectedCategoryIds.length === 0
            ? 'Select a category above to load its specification fields.'
            : 'No specification fields mapped to this category yet.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {visibleAttrs.map((entry) => (
            <DynamicSpecField
              key={entry.attributeId}
              entry={entry}
              value={specifications[entry.attribute.slug]}
              unitSymbol={entry.attribute.unitId ? unitMap.get(entry.attribute.unitId) : undefined}
              disabled={disabled}
              onChange={(next) => onChange({ ...specifications, [entry.attribute.slug]: next })}
            />
          ))}
        </div>
      )}

      <details
        open={customEntries.length > 0}
        className="rounded-md border border-slate-200 px-3 py-2"
      >
        <summary className="cursor-pointer select-none text-xs font-medium text-slate-700">
          Custom Specs{customEntries.length > 0 ? ` (${customEntries.length})` : ' (optional)'}
        </summary>
        <div className="mt-2.5 space-y-2">
          {customEntries.map(([k, v]) => (
            <div key={k} className="flex items-center gap-2 text-xs">
              <span className="font-mono font-semibold text-slate-700">{k}:</span>
              <input
                type="text"
                disabled={disabled}
                value={String(v ?? '')}
                onChange={(e) => onChange({ ...specifications, [k]: e.target.value })}
                className="touch-target flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs"
              />
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  const copy = { ...specifications };
                  delete copy[k];
                  onChange(copy);
                }}
                className="px-2 py-1 font-medium text-red-600"
              >
                Remove
              </button>
            </div>
          ))}
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              disabled={disabled}
              value={customKey}
              onChange={(e) => setCustomKey(e.target.value)}
              placeholder="Spec name (e.g. Warranty)"
              className="touch-target flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <input
              type="text"
              disabled={disabled}
              value={customVal}
              onChange={(e) => setCustomVal(e.target.value)}
              placeholder="Value (e.g. 2 Years)"
              className="touch-target flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs"
            />
            <button
              type="button"
              disabled={disabled || !customKey.trim()}
              onClick={addCustomSpec}
              className="touch-target rounded-md border border-slate-300 bg-white px-3 py-1 font-medium text-xs text-slate-700 disabled:opacity-40"
            >
              + Add
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}
