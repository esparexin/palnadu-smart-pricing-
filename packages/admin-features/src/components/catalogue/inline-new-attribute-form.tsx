'use client';

import React, { useState } from 'react';
import type { MasterAttributeDto, MasterUnitDto } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import {
  AttributeFormFields,
  EMPTY_ATTRIBUTE_DRAFT,
  findDuplicateAttribute,
  toMasterAttributePayload,
  validateAttributeDraft,
  type AttributeDraft,
} from './attribute-form-fields';

export function InlineNewAttributeForm({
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
        availableAttributes={existingAttributes}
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
