'use client';

import React, { useRef } from 'react';
import type { ResolvedProductFieldDto } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { createSelectAutoAdvanceProps } from '../../lib/form-auto-advance';
import { MultiSelectSpecButtons, PresetOrCustomTextField } from './dynamic-spec-widgets';

export function DynamicSpecField({
  field,
  value,
  onChange,
  disabled = false,
}: {
  field: ResolvedProductFieldDto;
  value: unknown;
  onChange: (next: unknown) => void;
  disabled?: boolean;
}) {
  const fieldId = `spec-${field.slug}`;
  const label = field.unitSymbol ? `${field.name} (${field.unitSymbol})` : field.name;
  const arrowNavRef = useRef(false);

  if (field.valueType === 'boolean') {
    return (
      <label className="flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800">
        <input
          id={fieldId}
          type="checkbox"
          disabled={disabled}
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-emerald-600"
        />
        <span className="text-xs font-medium">{field.name}</span>
      </label>
    );
  }

  if (field.valueType === 'select') {
    const selectProps = createSelectAutoAdvanceProps((next) => onChange(next), arrowNavRef);
    const strVal =
      typeof value === 'string' ? value : Array.isArray(value) ? String(value[0] ?? '') : '';
    return (
      <FormField id={fieldId} label={label} required={field.isRequired}>
        {(controlProps) => (
          <select
            {...controlProps}
            disabled={disabled}
            value={strVal}
            {...selectProps}
            className={fieldInputClass(false)}
          >
            <option value="">Select {field.name}...</option>
            {field.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}
      </FormField>
    );
  }

  if (field.valueType === 'multi_select') {
    return (
      <MultiSelectSpecButtons
        label={label}
        field={field}
        value={value}
        disabled={disabled}
        onChange={onChange}
      />
    );
  }

  if (field.valueType === 'text' && field.options.length > 0) {
    return (
      <PresetOrCustomTextField
        fieldId={fieldId}
        label={label}
        field={field}
        value={value}
        disabled={disabled}
        onChange={onChange}
      />
    );
  }

  const isNumeric = field.valueType === 'number';
  return (
    <FormField id={fieldId} label={label} required={field.isRequired}>
      {(controlProps) => (
        <input
          {...controlProps}
          type={isNumeric ? 'number' : 'text'}
          inputMode={isNumeric ? 'decimal' : 'text'}
          min={isNumeric && typeof field.minValue === 'number' ? field.minValue : undefined}
          max={isNumeric && typeof field.maxValue === 'number' ? field.maxValue : undefined}
          step={
            isNumeric ? (typeof field.stepValue === 'number' ? field.stepValue : 'any') : undefined
          }
          pattern={!isNumeric && field.validationRegex ? field.validationRegex : undefined}
          disabled={disabled}
          value={value === undefined || value === null ? '' : String(value)}
          onChange={(e) => {
            const v = e.target.value;
            onChange(isNumeric ? (v === '' ? '' : Number(v)) : v);
          }}
          className={fieldInputClass(false)}
        />
      )}
    </FormField>
  );
}
