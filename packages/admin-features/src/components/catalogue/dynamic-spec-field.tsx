'use client';

import React, { useRef, useState } from 'react';
import type { ResolvedProductFieldDto } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { createSelectAutoAdvanceProps, focusFieldById } from '../../lib/form-auto-advance';

const CUSTOM_OPTION_VALUE = '__custom__';

function PresetOrCustomTextField({
  fieldId,
  label,
  field,
  value,
  disabled,
  onChange,
}: {
  fieldId: string;
  label: string;
  field: ResolvedProductFieldDto;
  value: unknown;
  disabled: boolean;
  onChange: (next: unknown) => void;
}) {
  const strVal = value === undefined || value === null ? '' : String(value);
  const matchesOption = strVal === '' || field.options.some((o) => o.value === strVal);
  const [customMode, setCustomMode] = useState(!matchesOption);
  const arrowNavRef = useRef(false);
  const showCustom = customMode || !matchesOption;

  const selectProps = createSelectAutoAdvanceProps((next) => {
    if (next === CUSTOM_OPTION_VALUE) {
      setCustomMode(true);
      onChange('');
      focusFieldById(fieldId);
      return;
    }
    setCustomMode(false);
    onChange(next);
  }, arrowNavRef);

  return (
    <FormField
      id={fieldId}
      label={label}
      required={field.isRequired}
      rightAction={
        showCustom && (
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setCustomMode(false);
              if (!matchesOption) onChange('');
            }}
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            List
          </button>
        )
      }
    >
      {(controlProps) =>
        showCustom ? (
          <input
            {...controlProps}
            type="text"
            disabled={disabled}
            value={strVal}
            onChange={(e) => onChange(e.target.value)}
            placeholder={`Custom ${field.name} (e.g. 2.4MP, 3.2MP)`}
            className={fieldInputClass(false)}
          />
        ) : (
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
            <option value={CUSTOM_OPTION_VALUE}>Custom...</option>
          </select>
        )
      }
    </FormField>
  );
}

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
    const selected = Array.isArray(value) ? value.map(String) : [];
    const toggle = (val: string) =>
      onChange(selected.includes(val) ? selected.filter((v) => v !== val) : [...selected, val]);
    return (
      <div className="sm:col-span-2">
        <span className="mb-1.5 block text-xs font-medium text-slate-700">
          {label}
          {field.isRequired && (
            <span className="ml-0.5 text-red-600" aria-hidden="true">
              *
            </span>
          )}
        </span>
        <div className="flex flex-wrap gap-2">
          {field.options.map((opt) => {
            const active = selected.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                onClick={() => toggle(opt.value)}
                aria-pressed={active}
                className={`touch-target rounded-md px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {active ? '✓ ' : ''}
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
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
          step={isNumeric ? 'any' : undefined}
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
