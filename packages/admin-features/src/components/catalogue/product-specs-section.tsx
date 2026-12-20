'use client';

import React, { useMemo } from 'react';
import type {
  CategoryResponse,
  FormTemplateDto,
  MasterUnitDto,
  ResolvedProductFieldDto,
} from '@palnadu/contracts';
import { DynamicSpecField } from './dynamic-spec-field';
import { CustomSpecsDetails } from './product-specs-helpers';
import {
  applyLinkedSpecUpdate,
  deriveSpecDisplayGroups,
  useProductSpecsResolver,
} from './use-product-specs-resolver';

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
  const { resolvedFields, appliedTemplates, isResolving } = useProductSpecsResolver({
    selectedCategoryIds,
    templateId,
    specifications,
    onChange,
    onFieldsLoaded,
  });

  const fieldSlugs = useMemo(() => new Set(resolvedFields.map((f) => f.slug)), [resolvedFields]);
  const bySlug = useMemo(() => new Map(resolvedFields.map((f) => [f.slug, f])), [resolvedFields]);
  const { visibleFields, essentialFields, hasAdditionalValue, inlineFields, overflowAdditional } =
    useMemo(
      () => deriveSpecDisplayGroups(resolvedFields, bySlug, specifications),
      [resolvedFields, bySlug, specifications],
    );

  const customEntries =
    resolvedFields.length > 0
      ? Object.entries(specifications).filter(([k]) => !fieldSlugs.has(k))
      : [];

  const handleSpecChange = (slug: string, nextVal: unknown) =>
    onChange(applyLinkedSpecUpdate(resolvedFields, bySlug, specifications, slug, nextVal));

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
