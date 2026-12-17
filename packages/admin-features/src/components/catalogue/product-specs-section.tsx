'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  toResolvedFieldFromCategoryAttribute,
  type CategoryAttributeDto,
  type CategoryResponse,
  type MasterAttributeDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import {
  collectCategoryBranchIds,
  resolveInheritedCategoryAttributes,
} from '../../lib/category-hierarchy';
import { fetchAllPaginated } from '../../lib/catalogue-pagination';
import { isConditionalRuleSatisfied } from '../../lib/dynamic-specs';
import {
  AttributeFormFields,
  EMPTY_ATTRIBUTE_DRAFT,
  findDuplicateAttribute,
  toMasterAttributePayload,
  validateAttributeDraft,
  type AttributeDraft,
} from './attribute-form-fields';
import { DynamicSpecField } from './dynamic-spec-field';

function AvailableAttributesList({
  loading,
  available,
  disabled,
  busy,
  onSelect,
}: {
  loading: boolean;
  available: readonly MasterAttributeDto[];
  disabled: boolean;
  busy: boolean;
  onSelect: (attr: MasterAttributeDto) => void;
}) {
  if (loading) return <p className="text-xs text-slate-500">Loading...</p>;
  if (available.length === 0) {
    return (
      <p className="text-xs text-slate-500">No matching attributes. Click + Create New above.</p>
    );
  }
  return (
    <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
      {available.map((attr) => (
        <button
          key={attr.id}
          type="button"
          disabled={disabled || busy}
          onClick={() => onSelect(attr)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-500 hover:bg-emerald-50"
        >
          + {attr.name}
        </button>
      ))}
    </div>
  );
}

function InlineAttributePicker({
  existingSlugs,
  units,
  disabled,
  onAttach,
  onClose,
}: {
  existingSlugs: Set<string>;
  units: readonly MasterUnitDto[];
  disabled: boolean;
  onAttach: (attr: MasterAttributeDto) => Promise<void>;
  onClose: () => void;
}) {
  const [allAttrs, setAllAttrs] = useState<MasterAttributeDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<AttributeDraft>(EMPTY_ATTRIBUTE_DRAFT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchAllPaginated<MasterAttributeDto>((offset, limit) =>
      apiClient.masterData.listAttributes({ limit, offset }),
    )
      .then((items) => {
        if (active) setAllAttrs(items);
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

  const duplicate = findDuplicateAttribute(allAttrs, draft.name);

  const handleCreate = async () => {
    if (busy) return;
    const check = validateAttributeDraft(draft, allAttrs);
    if (check.error) return setError(check.error);
    setBusy(true);
    setError(null);
    try {
      const created = await apiClient.masterData.createAttribute(toMasterAttributePayload(draft));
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
    <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-800">
          {creating ? 'New Attribute' : 'Reuse Existing Attribute'}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setError(null);
              setCreating((v) => !v);
            }}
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

      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}

      {creating ? (
        <div className="space-y-2.5">
          <AttributeFormFields
            idPrefix="spec-attr-new"
            draft={draft}
            onChange={(patch) => {
              setError(null);
              setDraft((prev) => ({ ...prev, ...patch }));
            }}
            units={units}
            availableAttributes={allAttrs}
            disabled={disabled || busy}
            nameError={duplicate ? `"${duplicate.name}" already exists.` : null}
          />
          <div className="flex flex-wrap justify-end gap-2">
            {duplicate && !existingSlugs.has(duplicate.slug) && (
              <button
                type="button"
                disabled={disabled || busy}
                onClick={() => void handleSelectExisting(duplicate)}
                className="min-h-11 rounded-lg border border-emerald-600 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                Use &ldquo;{duplicate.name}&rdquo;
              </button>
            )}
            <button
              type="button"
              disabled={disabled || busy || !draft.name.trim() || Boolean(duplicate)}
              onClick={() => void handleCreate()}
              className="min-h-11 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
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
            className={fieldInputClass(false)}
          />
          <AvailableAttributesList
            loading={loading}
            available={available}
            disabled={disabled}
            busy={busy}
            onSelect={(attr) => void handleSelectExisting(attr)}
          />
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
        <span className="text-sm font-medium text-slate-700">
          Category Specifications
          {visibleAttrs.length > 0 && (
            <span className="ml-1.5 text-xs font-normal text-slate-500">
              ({visibleAttrs.length})
            </span>
          )}
        </span>
        <button
          type="button"
          disabled={disabled}
          onClick={() => setPickerOpen((v) => !v)}
          className="inline-flex min-h-[36px] items-center rounded-md px-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800 disabled:opacity-50"
        >
          {pickerOpen ? 'Cancel' : '+ Add Field'}
        </button>
      </div>

      {pickerOpen && (
        <InlineAttributePicker
          existingSlugs={attrSlugs}
          units={units}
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
              field={toResolvedFieldFromCategoryAttribute(entry, unitMap, '')}
              value={specifications[entry.attribute.slug]}
              disabled={disabled}
              onChange={(next) => onChange({ ...specifications, [entry.attribute.slug]: next })}
            />
          ))}
        </div>
      )}

      <details
        open={customEntries.length > 0}
        className="group rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2.5"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none text-xs font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
          <span>
            Custom Specs{customEntries.length > 0 ? ` (${customEntries.length})` : ' (optional)'}
          </span>
          <span
            aria-hidden="true"
            className="text-slate-400 transition-transform group-open:rotate-180"
          >
            ▾
          </span>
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
                className={fieldInputClass(false, 'emerald', 'flex-1')}
              />
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  const copy = { ...specifications };
                  delete copy[k];
                  onChange(copy);
                }}
                className="min-h-11 px-2 py-1 font-medium text-red-600"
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
              className={fieldInputClass(false, 'emerald', 'flex-1')}
            />
            <input
              type="text"
              disabled={disabled}
              value={customVal}
              onChange={(e) => setCustomVal(e.target.value)}
              placeholder="Value (e.g. 2 Years)"
              className={fieldInputClass(false, 'emerald', 'flex-1')}
            />
            <button
              type="button"
              disabled={disabled || !customKey.trim()}
              onClick={addCustomSpec}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              + Add
            </button>
          </div>
        </div>
      </details>
    </div>
  );
}
