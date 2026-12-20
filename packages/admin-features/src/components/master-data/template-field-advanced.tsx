'use client';

import React from 'react';
import {
  formatAttributeOptionsCsv,
  parseAttributeOptionsCsv,
  type MasterAttributeDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { ConditionalRuleEditor } from '../catalogue/conditional-rule-editor';
import type { TemplateFieldDraft } from './template-field-draft';

export function TemplateFieldRowActions({
  effectiveLabel,
  index,
  total,
  disabled,
  onMove,
  onRemove,
}: {
  effectiveLabel: string;
  index: number;
  total: number;
  disabled: boolean;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        disabled={disabled || index === 0}
        onClick={() => onMove(-1)}
        aria-label={`Move ${effectiveLabel} up`}
        className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40"
      >
        ↑
      </button>
      <button
        type="button"
        disabled={disabled || index === total - 1}
        onClick={() => onMove(1)}
        aria-label={`Move ${effectiveLabel} down`}
        className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50 disabled:opacity-40"
      >
        ↓
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={onRemove}
        className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-40"
      >
        Remove
      </button>
    </div>
  );
}

export function TemplateFieldAdvancedDetails({
  draft,
  units,
  availableAttributes,
  disabled,
  onPatch,
}: {
  draft: TemplateFieldDraft;
  units: readonly MasterUnitDto[];
  availableAttributes: readonly MasterAttributeDto[];
  disabled: boolean;
  onPatch: (patch: Partial<TemplateFieldDraft>) => void;
}) {
  const { attribute } = draft;
  const needsOptions = attribute.valueType === 'select' || attribute.valueType === 'multi_select';

  return (
    <details className="rounded-md bg-slate-50 px-2.5 py-1.5 text-xs">
      <summary className="cursor-pointer font-medium text-slate-600">
        Customize label, unit, options or visibility rule
      </summary>
      <div className="mt-2 space-y-2.5 pb-1">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input
            type="text"
            disabled={disabled}
            value={draft.labelOverride ?? ''}
            onChange={(e) => onPatch({ labelOverride: e.target.value || null })}
            placeholder={`Label override (default: ${attribute.name})`}
            className={fieldInputClass(false)}
          />
          {attribute.valueType === 'number' && (
            <select
              disabled={disabled}
              value={draft.unitIdOverride ?? ''}
              onChange={(e) => onPatch({ unitIdOverride: e.target.value || null })}
              className={fieldInputClass(false)}
            >
              <option value="">Default attribute unit</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.symbol})
                </option>
              ))}
            </select>
          )}
        </div>

        {needsOptions && (
          <input
            type="text"
            disabled={disabled}
            value={draft.optionsOverride ? formatAttributeOptionsCsv(draft.optionsOverride) : ''}
            onChange={(e) => {
              const raw = e.target.value;
              onPatch({
                optionsOverride: raw.trim() ? parseAttributeOptionsCsv(raw) : null,
              });
            }}
            placeholder={`Options override CSV (default: ${formatAttributeOptionsCsv(attribute.options)})`}
            className={fieldInputClass(false)}
          />
        )}

        <ConditionalRuleEditor
          rule={draft.conditionalRuleOverride}
          availableAttributes={availableAttributes}
          excludeAttributeId={attribute.id}
          disabled={disabled}
          onChange={(conditionalRuleOverride) => onPatch({ conditionalRuleOverride })}
        />
      </div>
    </details>
  );
}
