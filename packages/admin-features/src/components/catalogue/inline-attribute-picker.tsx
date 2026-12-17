'use client';

import React, { useEffect, useState } from 'react';
import type { MasterAttributeDto, MasterUnitDto } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { fetchAllPaginated } from '../../lib/catalogue-pagination';
import {
  AttributeFormFields,
  EMPTY_ATTRIBUTE_DRAFT,
  findDuplicateAttribute,
  toMasterAttributePayload,
  validateAttributeDraft,
  type AttributeDraft,
} from './attribute-form-fields';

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

export function InlineAttributePicker({
  existingSlugs,
  units,
  disabled,
  onAttach,
  onClose,
}: {
  existingSlugs: ReadonlySet<string>;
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
              {busy ? 'Creating...' : 'Create & Add'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search existing attributes..."
            className={fieldInputClass(false, 'emerald', 'bg-white')}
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
