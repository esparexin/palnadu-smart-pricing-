'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  applyFieldDefaultValues,
  hasSpecValue,
  isFieldVisiblySatisfied,
  type AppliedTemplateSummary,
  type CategoryResponse,
  type FormTemplateDto,
  type MasterUnitDto,
  type ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { DynamicSpecField } from './dynamic-spec-field';

const CONNECTIVITY_RECORDER_MAP: Readonly<Record<string, string>> = {
  bnc: 'dvr-xvr',
  'ethernet-ip': 'nvr-ip',
  'wi-fi-lan': 'nvr-ip',
  'wi-fi': 'standalone-app',
  'sim-4g-5g': 'standalone-app',
  'wi-fi-sim': 'standalone-app',
};

const CAMERA_PLACEMENT_MAP: Readonly<Record<string, string>> = {
  dome: 'indoor',
  turret: 'indoor',
  cube: 'indoor',
  bullet: 'outdoor',
  ptz: 'outdoor',
};

const LEGACY_OUTDOOR_VALUES = new Set(['ip65', 'ip66', 'ip67', 'ip68', 'indoor-outdoor']);
// Hidden in form inputs because Quick Setup sets these directly; kept in resolvedFields for conditional rules.
const HIDDEN_QUICK_TYPE_SLUGS = new Set(['camera-shape', 'cctv-accessory-type']);

function normalizeLegacySpecs(
  fields: readonly ResolvedProductFieldDto[],
  specs: Record<string, unknown>,
): Record<string, unknown> {
  const connField = fields.find((f) => f.slug === 'camera-connectivity');
  const rawConn = specs['camera-connectivity'];
  let next = specs;
  if (connField?.valueType === 'select' && Array.isArray(rawConn)) {
    const items = rawConn.map(String);
    const mapped =
      items.includes('wi-fi') && items.includes('ethernet-ip')
        ? 'wi-fi-lan'
        : items.includes('wi-fi') && items.includes('sim-4g-5g')
          ? 'wi-fi-sim'
          : (items[0] ?? '');
    next = { ...next, 'camera-connectivity': mapped };
  }
  const wpField = fields.find((f) => f.slug === 'weatherproof-rating');
  const rawWp = next['weatherproof-rating'];
  if (
    wpField &&
    typeof rawWp === 'string' &&
    LEGACY_OUTDOOR_VALUES.has(rawWp) &&
    !wpField.options.some((o) => o.value === rawWp)
  ) {
    next = { ...next, 'weatherproof-rating': 'outdoor' };
  }
  return applyFieldDefaultValues(fields, next);
}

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
  if (entries.length === 0) return null;
  return (
    <details className="group rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2.5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none text-xs font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
        <span>Other Saved Specs ({entries.length})</span>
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
      </div>
    </details>
  );
}

export function ProductSpecsSection({
  selectedCategoryIds,
  templateId = null,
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
  const [isResolving, setIsResolving] = useState(false);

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
      setIsResolving(false);
      return;
    }
    setIsResolving(true);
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
      })
      .finally(() => {
        if (active) setIsResolving(false);
      });
    return () => {
      active = false;
    };
  }, [categoryKey, selectedCategoryIds, templateId]);

  useEffect(() => {
    onFieldsLoaded?.(resolvedFields);
    if (resolvedFields.length === 0) return;
    const normalized = normalizeLegacySpecs(resolvedFields, specsRef.current);
    if (normalized !== specsRef.current) {
      onChangeRef.current(normalized);
    }
  }, [resolvedFields, onFieldsLoaded]);

  const fieldSlugs = useMemo(() => new Set(resolvedFields.map((f) => f.slug)), [resolvedFields]);
  const bySlug = useMemo(() => new Map(resolvedFields.map((f) => [f.slug, f])), [resolvedFields]);

  const visibleFields = useMemo(
    () =>
      resolvedFields.filter((f) => {
        if (HIDDEN_QUICK_TYPE_SLUGS.has(f.slug)) return false;
        if (f.slug === 'recorder-type' && specifications['recorder-type'] === 'nvr') return false;
        return isFieldVisiblySatisfied(f, bySlug, specifications);
      }),
    [resolvedFields, bySlug, specifications],
  );
  const essentialFields = visibleFields.filter((f) => f.section === 'essential');
  const additionalFields = visibleFields.filter((f) => f.section === 'additional');
  const hasAdditionalValue = additionalFields.some(
    (f) =>
      hasSpecValue(specifications[f.slug]) &&
      JSON.stringify(specifications[f.slug]) !== JSON.stringify(f.defaultValue),
  );
  const customEntries =
    resolvedFields.length > 0
      ? Object.entries(specifications).filter(([k]) => !fieldSlugs.has(k))
      : [];

  const handleSpecChange = (slug: string, nextVal: unknown) => {
    const nextSpecs: Record<string, unknown> = { ...specifications, [slug]: nextVal };
    if (slug === 'camera-connectivity' && typeof nextVal === 'string') {
      const mappedRecorder = CONNECTIVITY_RECORDER_MAP[nextVal];
      if (mappedRecorder && bySlug.has('recorder-compatibility')) {
        nextSpecs['recorder-compatibility'] = mappedRecorder;
      }
    } else if (slug === 'camera-shape' && typeof nextVal === 'string') {
      const mappedPlacement = CAMERA_PLACEMENT_MAP[nextVal];
      if (mappedPlacement && bySlug.has('weatherproof-rating')) {
        nextSpecs['weatherproof-rating'] = mappedPlacement;
      }
    }
    onChange(applyFieldDefaultValues(resolvedFields, nextSpecs));
  };

  const showInlineAdditional = visibleFields.length <= 12;
  const inlineFields = showInlineAdditional
    ? [...essentialFields, ...additionalFields]
    : essentialFields;
  const overflowAdditional = showInlineAdditional ? [] : additionalFields;
  const specGridClass =
    inlineFields.length > 8
      ? 'grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5'
      : 'grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-700">Specifications</span>
        {appliedTemplates.map((tpl) => (
          <span
            key={`${tpl.id}-${tpl.categoryId ?? 'explicit'}`}
            className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700"
          >
            {tpl.name}
          </span>
        ))}
      </div>

      {isResolving && visibleFields.length === 0 ? (
        <p className="text-xs text-slate-500">Loading specification fields...</p>
      ) : visibleFields.length === 0 ? (
        <p className="text-xs text-slate-500">
          {selectedCategoryIds.length === 0 && !templateId
            ? 'Select a product type or category to load specification fields.'
            : 'No specification fields configured for this selection yet.'}
        </p>
      ) : (
        <>
          {inlineFields.length > 0 && (
            <div className={specGridClass}>
              {inlineFields.map((field) => (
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

          {overflowAdditional.length > 0 && (
            <details
              open={hasAdditionalValue || essentialFields.length === 0}
              className="group rounded-lg border border-slate-200 bg-slate-50/40 px-3 py-2.5"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 select-none text-xs font-medium text-slate-700 [&::-webkit-details-marker]:hidden">
                <span>Additional Specifications ({overflowAdditional.length})</span>
                <span
                  aria-hidden="true"
                  className="text-slate-400 transition-transform group-open:rotate-180"
                >
                  ▾
                </span>
              </summary>
              <div className="mt-3 grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
                {overflowAdditional.map((field) => (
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
