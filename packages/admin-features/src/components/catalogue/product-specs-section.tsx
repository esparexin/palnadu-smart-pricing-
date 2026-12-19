'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  applyFieldDefaultValues,
  hasSpecValue,
  isFieldVisiblySatisfied,
  mergeResolvedFieldLists,
  toResolvedFieldFromCategoryAttribute,
  type AppliedTemplateSummary,
  type CategoryResponse,
  type FormTemplateDto,
  type MasterAttributeDto,
  type MasterUnitDto,
  type ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { DynamicSpecField } from './dynamic-spec-field';
import { InlineAttributePicker } from './inline-attribute-picker';

function CustomSpecsDetails({
  entries,
  specifications,
  disabled,
  onChange,
}: {
  entries: Array<[string, unknown]>;
  specifications: Record<string, unknown>;
  disabled: boolean;
  onChange: (next: Record<string, unknown>) => void;
}) {
  const [customKey, setCustomKey] = useState('');
  const [customVal, setCustomVal] = useState('');

  const addCustomSpec = () => {
    const k = customKey.trim();
    if (!k) return;
    onChange({ ...specifications, [k]: customVal.trim() });
    setCustomKey('');
    setCustomVal('');
  };

  return (
    <details
      open={entries.length > 0}
      className="group rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2.5"
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none text-xs font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
        <span>Custom Specs{entries.length > 0 ? ` (${entries.length})` : ' (optional)'}</span>
        <span
          aria-hidden="true"
          className="text-slate-400 transition-transform group-open:rotate-180"
        >
          ▾
        </span>
      </summary>
      <div className="mt-2.5 space-y-2">
        {entries.map(([k, v]) => (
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
  );
}

export function ProductSpecsSection({
  selectedCategoryIds,
  categories,
  units,
  templates = [],
  templateId = null,
  onTemplateIdChange,
  specifications,
  onChange,
  onFieldsLoaded,
  disabled = false,
}: {
  selectedCategoryIds: string[];
  categories: CategoryResponse[];
  units: MasterUnitDto[];
  templates?: readonly FormTemplateDto[];
  templateId?: string | null;
  onTemplateIdChange?: (id: string | null) => void;
  specifications: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  onFieldsLoaded?: (fields: ResolvedProductFieldDto[]) => void;
  disabled?: boolean;
}) {
  const [resolvedFields, setResolvedFields] = useState<ResolvedProductFieldDto[]>([]);
  const [appliedTemplates, setAppliedTemplates] = useState<AppliedTemplateSummary[]>([]);
  const [extraFields, setExtraFields] = useState<ResolvedProductFieldDto[]>([]);
  const [pickerOpen, setPickerOpen] = useState(false);

  const specsRef = useRef(specifications);
  specsRef.current = specifications;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const categoryKey = selectedCategoryIds.join(',');

  useEffect(() => {
    let active = true;
    if (selectedCategoryIds.length === 0 && !templateId) {
      setResolvedFields([]);
      setAppliedTemplates([]);
      return;
    }
    void apiClient.masterData.templates
      .resolveProductForm({ categoryIds: selectedCategoryIds, templateId })
      .then((res) => {
        if (!active) return;
        setResolvedFields(res.fields);
        setAppliedTemplates(res.appliedTemplates);
      })
      .catch(() => {
        if (active) {
          setResolvedFields([]);
          setAppliedTemplates([]);
        }
      });
    return () => {
      active = false;
    };
  }, [categoryKey, selectedCategoryIds, templateId]);

  const mergedFields = useMemo(
    () => mergeResolvedFieldLists([resolvedFields, extraFields]),
    [resolvedFields, extraFields],
  );

  useEffect(() => {
    onFieldsLoaded?.(mergedFields);
    if (mergedFields.length === 0) return;
    const withDefaults = applyFieldDefaultValues(mergedFields, specsRef.current);
    if (withDefaults !== specsRef.current) {
      onChangeRef.current(withDefaults);
    }
  }, [mergedFields, onFieldsLoaded]);

  const unitMap = useMemo(() => new Map(units.map((u) => [u.id, u.symbol])), [units]);
  const fieldSlugs = useMemo(() => new Set(mergedFields.map((f) => f.slug)), [mergedFields]);
  const bySlug = useMemo(() => new Map(mergedFields.map((f) => [f.slug, f])), [mergedFields]);

  const visibleFields = useMemo(
    () => mergedFields.filter((f) => isFieldVisiblySatisfied(f, bySlug, specifications)),
    [mergedFields, bySlug, specifications],
  );
  const essentialFields = visibleFields.filter((f) => f.section === 'essential');
  const additionalFields = visibleFields.filter((f) => f.section === 'additional');
  const hasAdditionalValue = additionalFields.some((f) => hasSpecValue(specifications[f.slug]));
  const customEntries = Object.entries(specifications).filter(([k]) => !fieldSlugs.has(k));

  const handleSpecChange = (slug: string, nextVal: unknown) => {
    const nextSpecs = { ...specifications, [slug]: nextVal };
    onChange(applyFieldDefaultValues(mergedFields, nextSpecs));
  };

  const handleAttachAttribute = async (attr: MasterAttributeDto) => {
    const primaryCat = categories.find(
      (c) => selectedCategoryIds.includes(c.id) && c.scope !== 'global',
    );
    if (primaryCat) {
      const res = await apiClient.masterData.getCategoryAttributes(primaryCat.id);
      if (!res.items.some((e) => e.attributeId === attr.id)) {
        await apiClient.masterData.setCategoryAttributes(primaryCat.id, [
          ...res.items.map((e) => ({
            attributeId: e.attributeId,
            isRequired: e.isRequired,
            sortOrder: e.sortOrder,
          })),
          { attributeId: attr.id, isRequired: false, sortOrder: res.items.length },
        ]);
      }
    }
    const added = toResolvedFieldFromCategoryAttribute(
      { attributeId: attr.id, isRequired: false, sortOrder: 99, attribute: attr },
      unitMap,
      primaryCat?.id ?? '',
      'essential',
    );
    setExtraFields((prev) =>
      prev.some((f) => f.attributeId === attr.id) ? prev : [...prev, added],
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-slate-700">Specifications</span>
          {appliedTemplates.map((tpl) => (
            <span
              key={`${tpl.id}-${tpl.categoryId ?? 'explicit'}`}
              className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
            >
              {tpl.name}
            </span>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {onTemplateIdChange && templates.length > 0 && (
            <select
              aria-label="Form template"
              title="Optional: choose a different field layout"
              disabled={disabled}
              value={templateId ?? ''}
              onChange={(e) => onTemplateIdChange(e.target.value || null)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700"
            >
              <option value="">Fields: Auto (by category)</option>
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={disabled}
            onClick={() => setPickerOpen((v) => !v)}
            className="inline-flex min-h-[36px] items-center rounded-md px-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
          >
            {pickerOpen ? 'Cancel' : '+ Add Field'}
          </button>
        </div>
      </div>

      {pickerOpen && (
        <InlineAttributePicker
          existingSlugs={fieldSlugs}
          units={units}
          disabled={disabled}
          onAttach={handleAttachAttribute}
          onClose={() => setPickerOpen(false)}
        />
      )}

      {visibleFields.length === 0 ? (
        <p className="text-xs text-slate-500">
          {selectedCategoryIds.length === 0 && !templateId
            ? 'Select a category or template to load specification fields.'
            : 'No specification fields configured for this selection yet.'}
        </p>
      ) : (
        <>
          {essentialFields.length > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {essentialFields.map((field) => (
                <DynamicSpecField
                  key={field.attributeId}
                  field={field}
                  value={specifications[field.slug]}
                  disabled={disabled}
                  onChange={(next) => handleSpecChange(field.slug, next)}
                />
              ))}
            </div>
          )}

          {additionalFields.length > 0 && (
            <details
              open={hasAdditionalValue || essentialFields.length === 0}
              className="group rounded-lg border border-slate-200 bg-slate-50/40 px-3 py-2.5"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none text-xs font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
                <span>Additional Specifications ({additionalFields.length})</span>
                <span
                  aria-hidden="true"
                  className="text-slate-400 transition-transform group-open:rotate-180"
                >
                  ▾
                </span>
              </summary>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {additionalFields.map((field) => (
                  <DynamicSpecField
                    key={field.attributeId}
                    field={field}
                    value={specifications[field.slug]}
                    disabled={disabled}
                    onChange={(next) => handleSpecChange(field.slug, next)}
                  />
                ))}
              </div>
            </details>
          )}
        </>
      )}

      <CustomSpecsDetails
        entries={customEntries}
        specifications={specifications}
        disabled={disabled}
        onChange={onChange}
      />
    </div>
  );
}
