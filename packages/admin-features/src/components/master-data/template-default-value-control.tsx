'use client';

import React from 'react';
import { fieldInputClass } from '@palnadu/ui/form-field';
import type { TemplateFieldDraft } from './template-field-draft';

export function DefaultValueControl({
  draft,
  disabled,
  onChange,
}: {
  draft: TemplateFieldDraft;
  disabled: boolean;
  onChange: (next: unknown | null) => void;
}) {
  const opts = draft.optionsOverride ?? draft.attribute.options;
  const { valueType } = draft.attribute;

  if (valueType === 'boolean') {
    return (
      <select
        aria-label={`Default value for ${draft.attribute.name}`}
        disabled={disabled}
        value={draft.defaultValue === null ? '' : String(draft.defaultValue)}
        onChange={(e) => {
          const val = e.target.value;
          onChange(val === '' ? null : val === 'true');
        }}
        className={fieldInputClass(false)}
      >
        <option value="">No default</option>
        <option value="true">Checked (Yes)</option>
        <option value="false">Unchecked (No)</option>
      </select>
    );
  }

  if (valueType === 'select' && opts.length > 0) {
    return (
      <select
        aria-label={`Default value for ${draft.attribute.name}`}
        disabled={disabled}
        value={typeof draft.defaultValue === 'string' ? draft.defaultValue : ''}
        onChange={(e) => onChange(e.target.value || null)}
        className={fieldInputClass(false)}
      >
        <option value="">No default</option>
        {opts.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    );
  }

  if (valueType === 'multi_select' && opts.length > 0) {
    const selected = Array.isArray(draft.defaultValue) ? draft.defaultValue.map(String) : [];
    const toggle = (val: string) => {
      const next = selected.includes(val) ? selected.filter((v) => v !== val) : [...selected, val];
      onChange(next.length > 0 ? next : null);
    };
    return (
      <div className="flex flex-wrap gap-1 pt-0.5">
        {opts.map((opt) => {
          const active = selected.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              onClick={() => toggle(opt.value)}
              className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-600'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <input
      type={valueType === 'number' ? 'number' : 'text'}
      disabled={disabled}
      aria-label={`Default value for ${draft.attribute.name}`}
      value={draft.defaultValue === null ? '' : String(draft.defaultValue)}
      onChange={(e) => {
        const raw = e.target.value;
        if (!raw) return onChange(null);
        if (valueType === 'number') {
          const num = Number(raw);
          onChange(Number.isFinite(num) ? num : null);
        } else {
          onChange(raw);
        }
      }}
      placeholder="Optional default"
      className={fieldInputClass(false)}
    />
  );
}
