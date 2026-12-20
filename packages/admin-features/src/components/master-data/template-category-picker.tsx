'use client';

import React, { useMemo } from 'react';
import type { CategoryResponse, MasterAttributeDto, MasterUnitDto } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import {
  AttributeFormFields,
  toMasterAttributePayload,
  validateAttributeDraft,
  type AttributeDraft,
} from '../catalogue/attribute-form-fields';
import { buildCategoryTreeRows } from '../../lib/category-hierarchy';

export async function createMasterAttributeForTemplate(
  attrDraft: AttributeDraft,
  attributes: readonly MasterAttributeDto[],
): Promise<MasterAttributeDto> {
  const check = validateAttributeDraft(attrDraft, attributes);
  if (check.error) throw new Error(check.error);
  return apiClient.masterData.createAttribute(toMasterAttributePayload(attrDraft));
}

export function TemplateNewAttributeBox({
  attrDraft,
  units,
  attributes,
  disabled,
  busy,
  createError,
  onDraftChange,
  onCreate,
}: {
  attrDraft: AttributeDraft;
  units: readonly MasterUnitDto[];
  attributes: readonly MasterAttributeDto[];
  disabled?: boolean;
  busy: boolean;
  createError: string | null;
  onDraftChange: (patch: Partial<AttributeDraft>) => void;
  onCreate: () => void;
}) {
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
      <AttributeFormFields
        idPrefix="tpl-new-attr"
        draft={attrDraft}
        onChange={onDraftChange}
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
          onClick={onCreate}
          className="touch-target rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {busy ? 'Creating...' : 'Create & Add Field'}
        </button>
      </div>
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
