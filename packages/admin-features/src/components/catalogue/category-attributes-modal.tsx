'use client';

import React, { useEffect, useState } from 'react';
import {
  MASTER_ATTRIBUTE_VALUE_TYPE_LABELS,
  type CategoryAttributeDto,
  type CategoryResponse,
  type MasterAttributeDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { DialogFooterActions, WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import {
  getCategoryAncestorChain,
  getInheritedParentAttributes,
  type InheritedAttributeEntry,
} from '../../lib/category-hierarchy';
import {
  AttributeFormFields,
  EMPTY_ATTRIBUTE_DRAFT,
  findDuplicateAttribute,
  toMasterAttributePayload,
  validateAttributeDraft,
  type AttributeDraft,
} from './attribute-form-fields';

interface MappedState {
  selected: boolean;
  isRequired: boolean;
}

function signatureOf(m: Map<string, MappedState>): string {
  return Array.from(m.entries())
    .filter(([, v]) => v.selected)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, v]) => `${id}:${v.isRequired ? '1' : '0'}`)
    .join('|');
}

async function listAllMasterAttributes(): Promise<MasterAttributeDto[]> {
  const pageSize = 100;
  const first = await apiClient.masterData.listAttributes({ limit: pageSize, offset: 0 });
  if (first.total <= first.items.length) return first.items;
  const items = [...first.items];
  for (let offset = items.length; offset < first.total; offset += pageSize) {
    const page = await apiClient.masterData.listAttributes({ limit: pageSize, offset });
    items.push(...page.items);
    if (page.items.length === 0) break;
  }
  return items;
}

function InheritedAttributesNote({ inherited }: { inherited: InheritedAttributeEntry[] }) {
  if (inherited.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
      <p className="font-medium text-slate-700">Inherited from parent ({inherited.length}):</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {inherited.map(({ entry, sourceCategoryName }) => (
          <span
            key={entry.attributeId}
            title={`Inherited from ${sourceCategoryName}`}
            className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-slate-700"
          >
            {entry.attribute.name}
            {entry.isRequired ? ' *' : ''}
            <span className="text-slate-400">({sourceCategoryName})</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function InlineNewAttributeForm({
  existingAttributes,
  units,
  onCreated,
  onReuseExisting,
  onCancel,
  onError,
}: {
  existingAttributes: readonly MasterAttributeDto[];
  units: readonly MasterUnitDto[];
  onCreated: (attr: MasterAttributeDto) => void;
  onReuseExisting: (attr: MasterAttributeDto) => void;
  onCancel: () => void;
  onError: (message: string) => void;
}) {
  const [draft, setDraft] = useState<AttributeDraft>(EMPTY_ATTRIBUTE_DRAFT);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const duplicate = findDuplicateAttribute(existingAttributes, draft.name);

  const handleCreate = async () => {
    if (busy) return;
    const check = validateAttributeDraft(draft, existingAttributes);
    if (check.error) {
      setFieldError(check.error);
      return;
    }
    setFieldError(null);
    setBusy(true);
    try {
      const created = await apiClient.masterData.createAttribute(toMasterAttributePayload(draft));
      setDraft(EMPTY_ATTRIBUTE_DRAFT);
      onCreated(created);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to create attribute');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/40 p-3">
      <AttributeFormFields
        idPrefix="cat-attr-new"
        draft={draft}
        onChange={(patch) => {
          setFieldError(null);
          setDraft((prev) => ({ ...prev, ...patch }));
        }}
        units={units}
        disabled={busy}
        autoFocus
        nameError={duplicate ? `"${duplicate.name}" already exists.` : fieldError}
      />
      <div className="flex flex-wrap items-center justify-end gap-2">
        {duplicate && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onReuseExisting(duplicate)}
            className="min-h-11 rounded-lg border border-emerald-600 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            Select &ldquo;{duplicate.name}&rdquo;
          </button>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={busy || !draft.name.trim() || Boolean(duplicate)}
          onClick={() => void handleCreate()}
          className="min-h-11 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? 'Adding...' : 'Add & Select'}
        </button>
      </div>
    </div>
  );
}

export function CategoryAttributesModal({
  category,
  categories = [],
  onClose,
}: {
  category: CategoryResponse | null;
  categories?: CategoryResponse[];
  onClose: () => void;
}) {
  const { notify } = useNotification();
  const [attributes, setAttributes] = useState<MasterAttributeDto[]>([]);
  const [units, setUnits] = useState<MasterUnitDto[]>([]);
  const [mapped, setMapped] = useState<Map<string, MappedState>>(new Map());
  const [inherited, setInherited] = useState<InheritedAttributeEntry[]>([]);
  const [initialSignature, setInitialSignature] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addingNew, setAddingNew] = useState(false);

  useEffect(() => {
    if (!category) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      setSearch('');
      setAddingNew(false);
      try {
        const ancestors = getCategoryAncestorChain(category.id, categories).slice(0, -1);
        const [allAttrs, unitsRes, catRes, ...ancestorRes] = await Promise.all([
          listAllMasterAttributes(),
          apiClient.masterData.listUnits({ limit: 100 }),
          apiClient.masterData.getCategoryAttributes(category.id),
          ...ancestors.map(async (anc) => ({
            id: anc.id,
            res: await apiClient.masterData.getCategoryAttributes(anc.id),
          })),
        ]);
        if (!active) return;
        setAttributes(allAttrs);
        setUnits(unitsRes.items);
        const next = new Map<string, MappedState>();
        for (const item of catRes.items) {
          next.set(item.attributeId, { selected: true, isRequired: item.isRequired });
        }
        setMapped(next);
        setInitialSignature(signatureOf(next));

        const ancestorMap = new Map<string, CategoryAttributeDto[]>();
        for (const row of ancestorRes) ancestorMap.set(row.id, row.res.items);
        setInherited(getInheritedParentAttributes(category, categories, ancestorMap));
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load fields');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [category, categories]);

  if (!category) return null;

  const inheritedIds = new Set(inherited.map((item) => item.entry.attributeId));
  const selectAttr = (id: string) => {
    setMapped((prev) => {
      if (prev.get(id)?.selected) return prev;
      return new Map(prev).set(id, { selected: true, isRequired: false });
    });
  };
  const toggleAttr = (id: string) => {
    setMapped((prev) => {
      const next = new Map(prev);
      if (next.get(id)?.selected) next.delete(id);
      else next.set(id, { selected: true, isRequired: false });
      return next;
    });
  };
  const toggleRequired = (id: string) => {
    setMapped((prev) => {
      const next = new Map(prev);
      const curr = next.get(id);
      if (curr) next.set(id, { selected: true, isRequired: !curr.isRequired });
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const items = attributes
        .filter((a) => mapped.get(a.id)?.selected)
        .map((a, idx) => ({
          attributeId: a.id,
          isRequired: Boolean(mapped.get(a.id)?.isRequired),
          sortOrder: idx,
        }));
      await apiClient.masterData.setCategoryAttributes(category.id, items);
      notify({ type: 'success', message: `Saved fields for ${category.name}.` });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save fields');
    } finally {
      setSaving(false);
    }
  };

  const query = search.trim().toLowerCase();
  const visibleAttributes = attributes.filter(
    (a) => !query || a.name.toLowerCase().includes(query) || a.slug.toLowerCase().includes(query),
  );
  const selectedCount = Array.from(mapped.values()).filter((v) => v.selected).length;

  return (
    <WorkflowDialog
      size="md"
      title={`Fields · ${category.name}`}
      onClose={onClose}
      dirty={!loading && signatureOf(mapped) !== initialSignature}
      busy={saving}
      footer={
        <DialogFooterActions
          busy={saving}
          disabled={loading}
          submitLabel="Save Fields"
          onCancel={onClose}
          onSubmit={() => void handleSave()}
        />
      }
    >
      <div className="space-y-3">
        {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}
        <InheritedAttributesNote inherited={inherited} />

        {!loading && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {attributes.length > 0 ? (
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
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
                onClick={() => setAddingNew(true)}
                className="min-h-11 shrink-0 rounded-lg border border-emerald-600 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                + New Attribute
              </button>
            )}
          </div>
        )}

        {addingNew && (
          <InlineNewAttributeForm
            existingAttributes={attributes}
            units={units}
            onError={setError}
            onCancel={() => setAddingNew(false)}
            onReuseExisting={(existing) => {
              selectAttr(existing.id);
              setAddingNew(false);
            }}
            onCreated={(created) => {
              setAttributes((prev) => [...prev, created]);
              selectAttr(created.id);
              setAddingNew(false);
            }}
          />
        )}

        {loading ? (
          <p className="py-3 text-sm text-slate-500">Loading attributes...</p>
        ) : attributes.length > 0 && visibleAttributes.length === 0 ? (
          <p className="py-3 text-sm text-slate-500">No attributes matched your search.</p>
        ) : visibleAttributes.length > 0 ? (
          <div className="space-y-1.5">
            {selectedCount > 0 && (
              <p className="text-xs font-medium text-slate-500">
                {selectedCount} field{selectedCount === 1 ? '' : 's'} assigned
              </p>
            )}
            {visibleAttributes.map((attr) => {
              const state = mapped.get(attr.id);
              const selected = Boolean(state?.selected);
              return (
                <div
                  key={attr.id}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 ${
                    selected ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-200 bg-white'
                  }`}
                >
                  <label className="flex min-w-0 flex-1 items-center gap-2.5 text-sm font-medium text-slate-800">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleAttr(attr.id)}
                      className="h-4 w-4 shrink-0 rounded border-slate-300 text-emerald-600"
                    />
                    <span className="truncate">
                      {attr.name}{' '}
                      <span className="text-xs font-normal text-slate-500">
                        · {MASTER_ATTRIBUTE_VALUE_TYPE_LABELS[attr.valueType]}
                      </span>
                    </span>
                    {inheritedIds.has(attr.id) && (
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-normal text-slate-600">
                        Inherited
                      </span>
                    )}
                  </label>
                  {selected && (
                    <label className="flex shrink-0 items-center gap-1.5 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(state?.isRequired)}
                        onChange={() => toggleRequired(attr.id)}
                        className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                      />
                      Required
                    </label>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </WorkflowDialog>
  );
}
