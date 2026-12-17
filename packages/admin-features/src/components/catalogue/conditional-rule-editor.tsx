'use client';

import React from 'react';
import type { MasterAttributeDto, MasterConditionalRule } from '@palnadu/contracts';
import { fieldInputClass } from '@palnadu/ui/form-field';

type Operator = MasterConditionalRule['operator'];

function RuleValueControl({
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

export function ConditionalRuleEditor({
  rule,
  availableAttributes,
  excludeAttributeId,
  disabled = false,
  onChange,
}: {
  rule: MasterConditionalRule | null;
  availableAttributes: readonly MasterAttributeDto[];
  excludeAttributeId?: string;
  disabled?: boolean;
  onChange: (next: MasterConditionalRule | null) => void;
}) {
  const candidates = availableAttributes.filter((a) => a.id !== excludeAttributeId);
  if (candidates.length === 0 && !rule) return null;

  const selectedAttr = rule
    ? candidates.find((a) => a.slug === rule.dependsOnAttributeSlug)
    : undefined;

  const enableRule = () => {
    const first = candidates[0];
    if (!first) return;
    onChange({
      dependsOnAttributeSlug: first.slug,
      operator: 'eq',
      value: first.options[0]?.value ?? '',
    });
  };

  return (
    <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
      <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
        <input
          type="checkbox"
          disabled={disabled}
          checked={Boolean(rule)}
          onChange={(e) => (e.target.checked ? enableRule() : onChange(null))}
          className="h-4 w-4 rounded border-slate-300 text-emerald-600"
        />
        <span>Show only when another field matches</span>
      </label>

      {rule && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <select
            disabled={disabled}
            aria-label="Depends on field"
            value={rule.dependsOnAttributeSlug}
            onChange={(e) => {
              const nextAttr = candidates.find((a) => a.slug === e.target.value);
              onChange({
                dependsOnAttributeSlug: e.target.value,
                operator: rule.operator,
                value:
                  rule.operator === 'in'
                    ? nextAttr?.options[0]
                      ? [nextAttr.options[0].value]
                      : ['']
                    : (nextAttr?.options[0]?.value ?? ''),
              });
            }}
            className={fieldInputClass(false)}
          >
            {candidates.map((attr) => (
              <option key={attr.id} value={attr.slug}>
                {attr.name}
              </option>
            ))}
          </select>

          <select
            disabled={disabled}
            aria-label="Condition operator"
            value={rule.operator}
            onChange={(e) => {
              const op = e.target.value as Operator;
              const nextVal =
                op === 'in'
                  ? Array.isArray(rule.value)
                    ? rule.value
                    : [rule.value || selectedAttr?.options[0]?.value || '']
                  : Array.isArray(rule.value)
                    ? (rule.value[0] ?? '')
                    : rule.value;
              onChange({ ...rule, operator: op, value: nextVal });
            }}
            className={fieldInputClass(false)}
          >
            <option value="eq">Equals</option>
            <option value="neq">Not equal</option>
            <option value="in">Matches any</option>
          </select>

          <RuleValueControl
            targetAttr={selectedAttr}
            operator={rule.operator}
            value={rule.value}
            disabled={disabled}
            onChange={(val) => onChange({ ...rule, value: val })}
          />
        </div>
      )}
    </div>
  );
}
