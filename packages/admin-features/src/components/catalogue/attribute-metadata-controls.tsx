'use client';

import React from 'react';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import type { AttributeDraft } from './attribute-draft-helpers';

export function AttributeMetadataControls({
  idPrefix,
  draft,
  disabled,
  onChange,
}: {
  idPrefix: string;
  draft: AttributeDraft;
  disabled: boolean;
  onChange: (patch: Partial<AttributeDraft>) => void;
}) {
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField id={`${idPrefix}-group`} label="Display Group (optional)">
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              disabled={disabled}
              value={draft.displayGroup ?? ''}
              onChange={(e) => onChange({ displayGroup: e.target.value })}
              placeholder="e.g. Camera Architecture"
              className={fieldInputClass(false, 'emerald', 'bg-white')}
            />
          )}
        </FormField>

        {draft.valueType === 'text' && (
          <FormField id={`${idPrefix}-regex`} label="Validation Regex (optional)">
            {(controlProps) => (
              <input
                {...controlProps}
                type="text"
                disabled={disabled}
                value={draft.validationRegex ?? ''}
                onChange={(e) => onChange({ validationRegex: e.target.value })}
                placeholder="e.g. ^[A-Z0-9-]+$"
                className={fieldInputClass(false, 'emerald', 'bg-white font-mono text-xs')}
              />
            )}
          </FormField>
        )}
      </div>

      {draft.valueType === 'number' && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <FormField id={`${idPrefix}-min`} label="Min Value">
            {(p) => (
              <input
                {...p}
                type="number"
                step="any"
                disabled={disabled}
                value={draft.minValue ?? ''}
                onChange={(e) => onChange({ minValue: e.target.value })}
                className={fieldInputClass(false, 'emerald', 'bg-white')}
              />
            )}
          </FormField>
          <FormField id={`${idPrefix}-max`} label="Max Value">
            {(p) => (
              <input
                {...p}
                type="number"
                step="any"
                disabled={disabled}
                value={draft.maxValue ?? ''}
                onChange={(e) => onChange({ maxValue: e.target.value })}
                className={fieldInputClass(false, 'emerald', 'bg-white')}
              />
            )}
          </FormField>
          <FormField id={`${idPrefix}-step`} label="Step">
            {(p) => (
              <input
                {...p}
                type="number"
                step="any"
                min="0"
                disabled={disabled}
                value={draft.stepValue ?? ''}
                onChange={(e) => onChange({ stepValue: e.target.value })}
                className={fieldInputClass(false, 'emerald', 'bg-white')}
              />
            )}
          </FormField>
        </div>
      )}

      <div className="flex flex-wrap gap-4 text-xs text-slate-700">
        {(
          [
            ['isSearchable', 'Searchable'],
            ['isFilterable', 'Filterable'],
            ['isDisplayable', 'Display on Storefront'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              disabled={disabled}
              checked={draft[key] ?? true}
              onChange={(e) => onChange({ [key]: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
