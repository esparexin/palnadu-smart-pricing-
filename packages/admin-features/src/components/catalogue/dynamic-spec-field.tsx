'use client';

import React from 'react';
import type { CategoryAttributeDto } from '@palnadu/contracts';

export function DynamicSpecField({
  entry,
  value,
  unitSymbol,
  onChange,
  disabled = false,
}: {
  entry: CategoryAttributeDto;
  value: unknown;
  unitSymbol?: string;
  onChange: (next: unknown) => void;
  disabled?: boolean;
}) {
  const { attribute, isRequired } = entry;
  const fieldId = `spec-${attribute.slug}`;
  const label = (
    <label htmlFor={fieldId} className="block font-medium text-slate-700 text-xs">
      {attribute.name}
      {isRequired ? ' *' : ''}
      {unitSymbol ? <span className="ml-1 text-slate-400">({unitSymbol})</span> : null}
    </label>
  );

  if (attribute.valueType === 'boolean') {
    return (
      <label className="flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-800">
        <input
          id={fieldId}
          type="checkbox"
          disabled={disabled}
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-emerald-600"
        />
        <span className="text-xs font-medium">{attribute.name}</span>
      </label>
    );
  }

  if (attribute.valueType === 'select') {
    return (
      <div>
        {label}
        <select
          id={fieldId}
          disabled={disabled}
          required={isRequired}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
        >
          <option value="">Select {attribute.name}...</option>
          {attribute.options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (attribute.valueType === 'multi_select') {
    const selected = Array.isArray(value) ? value.map(String) : [];
    const toggle = (val: string) =>
      onChange(selected.includes(val) ? selected.filter((v) => v !== val) : [...selected, val]);
    return (
      <div className="sm:col-span-2">
        <span className="block font-medium text-slate-700 text-xs mb-1.5">
          {attribute.name}
          {isRequired ? ' *' : ''}
        </span>
        <div className="flex flex-wrap gap-2">
          {attribute.options.map((opt) => {
            const active = selected.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                onClick={() => toggle(opt.value)}
                aria-pressed={active}
                className={`touch-target rounded px-2.5 py-1 text-xs font-medium ${active ? 'bg-emerald-600 text-white' : 'border border-slate-300 bg-white text-slate-700'}`}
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

  const isNumeric = attribute.valueType === 'number';
  return (
    <div>
      {label}
      <input
        id={fieldId}
        type={isNumeric ? 'number' : 'text'}
        inputMode={isNumeric ? 'decimal' : 'text'}
        step={isNumeric ? 'any' : undefined}
        required={isRequired}
        disabled={disabled}
        value={value === undefined || value === null ? '' : String(value)}
        onChange={(e) => {
          const v = e.target.value;
          onChange(isNumeric ? (v === '' ? '' : Number(v)) : v);
        }}
        className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none disabled:opacity-50"
      />
    </div>
  );
}
