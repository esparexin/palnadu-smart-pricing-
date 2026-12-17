'use client';

import React, { useEffect, useState } from 'react';
import {
  slugify,
  type CategoryAttributeDto,
  type CategoryResponse,
  type MasterAttributeDto,
  type MasterAttributeValueType,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import {
  getCategoryAncestorChain,
  getInheritedParentAttributes,
  type InheritedAttributeEntry,
} from '../../lib/category-hierarchy';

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
  onCreated,
  onError,
}: {
  onCreated: (attr: MasterAttributeDto) => void;
  onError: (message: string) => void;
}) {
  const [name, setName] = useState('');
  const [valueType, setValueType] = useState<MasterAttributeValueType>('text');
  const [optionsCsv, setOptionsCsv] = useState('');
  const [busy, setBusy] = useState(false);

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      const parsedOpts = optionsCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((label) => ({ value: slugify(label) || label.toLowerCase(), label }));
      const created = await apiClient.masterData.createAttribute({
        name: trimmed,
        slug: slugify(trimmed),
        valueType,
        unitId: null,
        allowMultiple: valueType === 'multi_select',
        options: valueType === 'select' || valueType === 'multi_select' ? parsedOpts : [],
      });
      setName('');
      setOptionsCsv('');
      setValueType('text');
      onCreated(created);
    } catch (err: unknown) {
      onError(err instanceof Error ? err.message : 'Unable to create attribute');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2.5 rounded-lg border border-emerald-200 bg-emerald-50/40 p-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <input
          type="text"
          disabled={busy}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Attribute name (e.g. Resolution)"
          aria-label="New attribute name"
          className="touch-target rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none sm:col-span-2"
        />
        <select
          disabled={busy}
          value={valueType}
          onChange={(e) => setValueType(e.target.value as MasterAttributeValueType)}
          aria-label="New attribute type"
          className="touch-target rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none"
        >
          <option value="text">Text</option>
          <option value="number">Number</option>
          <option value="boolean">Yes / No</option>
          <option value="select">Single Select</option>
          <option value="multi_select">Multi Select</option>
        </select>
      </div>
      {(valueType === 'select' || valueType === 'multi_select') && (
        <input
          type="text"
          disabled={busy}
          value={optionsCsv}
          onChange={(e) => setOptionsCsv(e.target.value)}
          placeholder="Options comma separated (e.g. 2MP, 4MP, 8MP)"
          aria-label="Attribute options"
          className="touch-target w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm focus:border-emerald-500 focus:outline-none"
        />
      )}
      <div className="flex justify-end">
        <button
          type="button"
          disabled={busy || !name.trim()}
          onClick={() => void handleCreate()}
          className="touch-target rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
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
        const [allRes, catRes, ...ancestorRes] = await Promise.all([
          apiClient.masterData.listAttributes({ limit: 100 }),
          apiClient.masterData.getCategoryAttributes(category.id),
          ...ancestors.map(async (anc) => ({
            id: anc.id,
            res: await apiClient.masterData.getCategoryAttributes(anc.id),
          })),
        ]);
        if (!active) return;
        setAttributes(allRes.items);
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

  return (
    <WorkflowDialog
      size="lg"
      title={`Fields · ${category.name}`}
      onClose={onClose}
      dirty={!loading && signatureOf(mapped) !== initialSignature}
      busy={saving}
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="touch-target rounded-md border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || loading}
            onClick={() => void handleSave()}
            className="touch-target rounded-md bg-emerald-700 px-4 py-2 font-semibold text-xs text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Fields'}
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}
        <InheritedAttributesNote inherited={inherited} />

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reusable attributes..."
            aria-label="Search attributes"
            className="touch-target flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setAddingNew((v) => !v)}
            className="touch-target shrink-0 rounded-md border border-emerald-600 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
          >
            {addingNew ? 'Close New Field' : '+ New Attribute'}
          </button>
        </div>

        {addingNew && (
          <InlineNewAttributeForm
            onError={setError}
            onCreated={(created) => {
              setAttributes((prev) => [...prev, created]);
              setMapped((prev) =>
                new Map(prev).set(created.id, { selected: true, isRequired: false }),
              );
              setAddingNew(false);
            }}
          />
        )}

        {loading ? (
          <p className="py-4 text-sm text-slate-500">Loading attributes...</p>
        ) : visibleAttributes.length === 0 ? (
          <p className="py-4 text-sm text-slate-500">
            {attributes.length === 0
              ? `No attributes yet. Use + New Attribute above to add fields for ${category.name}.`
              : 'No attributes matched your search.'}
          </p>
        ) : (
          <div className="space-y-1.5">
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
                      <span className="font-mono text-xs text-slate-400">({attr.valueType})</span>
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
        )}
      </div>
    </WorkflowDialog>
  );
}
