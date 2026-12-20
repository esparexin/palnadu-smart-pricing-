'use client';

import React from 'react';
import type { MasterAttributeDto, MasterConditionalRule } from '@palnadu/contracts';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { type Operator, RuleValueControl } from './conditional-rule-value-control';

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
