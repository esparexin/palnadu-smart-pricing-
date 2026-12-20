'use client';

import React from 'react';
import type { MasterAttributeDto, MasterConditionalRule } from '@palnadu/contracts';
import { fieldInputClass } from '@palnadu/ui/form-field';

export type Operator = MasterConditionalRule['operator'];

export function RuleValueControl({
  targetAttr,
  operator,
  value,
  disabled,
  onChange,
}: {
  targetAttr?: MasterAttributeDto;
  operator: Operator;
  value: MasterConditionalRule['value'];
  disabled: boolean;
  onChange: (next: MasterConditionalRule['value']) => void;
}) {
  const options = targetAttr?.options ?? [];
  if (operator === 'in' && options.length > 0) {
    const selected = Array.isArray(value) ? value : value ? [value] : [];
    const toggle = (optVal: string) => {
      const next = selected.includes(optVal)
        ? selected.filter((v) => v !== optVal)
        : [...selected, optVal];
      onChange(next.length > 0 ? next : [optVal]);
    };
    return (
      <div className="flex flex-wrap gap-1.5 sm:col-span-3">
        {options.map((opt) => {
          const active = selected.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              onClick={() => toggle(opt.value)}
              className={`rounded px-2 py-1 text-[11px] font-medium ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'border border-slate-300 bg-white text-slate-700'
              }`}
            >
              {active ? '✓ ' : ''}
              {opt.label}
            </button>
          );
        })}
      </div>
    );
  }

  if (options.length > 0) {
    const strVal = Array.isArray(value) ? (value[0] ?? '') : value;
    return (
      <select
        disabled={disabled}
        aria-label="Condition value"
        value={strVal}
        onChange={(e) => onChange(e.target.value)}
        className={fieldInputClass(false)}
      >
        <option value="">Select value...</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    );
  }

  const textVal = Array.isArray(value) ? value.join(', ') : value;
  return (
    <input
      type="text"
      disabled={disabled}
      aria-label="Condition value"
      value={textVal}
      onChange={(e) => {
        const raw = e.target.value;
        onChange(
          operator === 'in'
            ? raw
                .split(',')
                .map((v) => v.trim())
                .filter(Boolean)
            : raw,
        );
      }}
      placeholder={operator === 'in' ? 'val1, val2' : 'Expected value'}
      className={fieldInputClass(false)}
    />
  );
}
