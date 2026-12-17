'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  applyFieldDefaultValues,
  isFieldVisiblySatisfied,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { DynamicSpecField } from '../catalogue/dynamic-spec-field';
import { toResolvedFieldFromDraft, type TemplateFieldDraft } from './template-field-row';

export function TemplatePreviewPane({
  templateName,
  fields,
  units,
}: {
  templateName: string;
  fields: readonly TemplateFieldDraft[];
  units: readonly MasterUnitDto[];
}) {
  const unitSymbols = useMemo(() => new Map(units.map((u) => [u.id, u.symbol])), [units]);
  const resolved = useMemo(
    () => fields.map((f, idx) => toResolvedFieldFromDraft(f, idx, unitSymbols)),
    [fields, unitSymbols],
  );
  const [values, setValues] = useState<Record<string, unknown>>({});

  useEffect(() => {
    setValues((prev) => applyFieldDefaultValues(resolved, prev));
  }, [resolved]);

  const bySlug = useMemo(() => new Map(resolved.map((f) => [f.slug, f])), [resolved]);
  const visible = useMemo(
    () => resolved.filter((f) => isFieldVisiblySatisfied(f, bySlug, values)),
    [resolved, bySlug, values],
  );
  const essential = visible.filter((f) => f.section === 'essential');
  const additional = visible.filter((f) => f.section === 'additional');

  const handleFieldChange = (slug: string, nextVal: unknown) => {
    setValues((prev) => applyFieldDefaultValues(resolved, { ...prev, [slug]: nextVal }));
  };

  if (resolved.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
        Add at least one field to preview the product form.
      </p>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
        <span className="text-xs font-semibold text-slate-700">
          Live Add Product Preview{templateName.trim() ? `: ${templateName.trim()}` : ''}
        </span>
        <span className="text-[11px] text-slate-500">
          {visible.length} active field{visible.length === 1 ? '' : 's'}
        </span>
      </div>

      {essential.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {essential.map((field) => (
            <DynamicSpecField
              key={field.attributeId}
              field={field}
              value={values[field.slug]}
              onChange={(next) => handleFieldChange(field.slug, next)}
            />
          ))}
        </div>
      )}

      {additional.length > 0 && (
        <details className="rounded-lg border border-slate-200 bg-white p-3">
          <summary className="cursor-pointer text-xs font-medium text-slate-700">
            Additional Specifications ({additional.length})
          </summary>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {additional.map((field) => (
              <DynamicSpecField
                key={field.attributeId}
                field={field}
                value={values[field.slug]}
                onChange={(next) => handleFieldChange(field.slug, next)}
              />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
