'use client';

import React from 'react';
import {
  formatAttributeOptionsCsv,
  parseAttributeOptionsCsv,
  toResolvedFieldFromTemplate,
  type MasterAttributeDto,
  type MasterAttributeOption,
  type MasterConditionalRule,
  type MasterUnitDto,
  type ResolvedProductFieldDto,
  type TemplateFieldDto,
  type TemplateFieldInput,
  type TemplateFieldSection,
} from '@palnadu/contracts';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { ConditionalRuleEditor } from '../catalogue/conditional-rule-editor';

export interface TemplateFieldDraft {
  attributeId: string;
  attribute: MasterAttributeDto;
  section: TemplateFieldSection;
  isRequired: boolean;
  defaultValue: unknown | null;
  labelOverride: string | null;
  unitIdOverride: string | null;
  optionsOverride: MasterAttributeOption[] | null;
  conditionalRuleOverride: MasterConditionalRule | null;
  isVariantOption: boolean;
}

export function createFieldDraftFromAttribute(
  attribute: MasterAttributeDto,
  section: TemplateFieldSection = 'essential',
): TemplateFieldDraft {
  return {
    attributeId: attribute.id,
    attribute,
    section,
    isRequired: false,
    defaultValue: null,
    labelOverride: null,
    unitIdOverride: null,
    optionsOverride: null,
    conditionalRuleOverride: null,
    isVariantOption: false,
  };
}

export function toTemplateFieldDraft(field: TemplateFieldDto): TemplateFieldDraft {
  return {
    attributeId: field.attributeId,
    attribute: field.attribute,
    section: field.section,
    isRequired: field.isRequired,
    defaultValue: field.defaultValue ?? null,
    labelOverride: field.labelOverride ?? null,
    unitIdOverride: field.unitIdOverride ?? null,
    optionsOverride: field.optionsOverride ?? null,
    conditionalRuleOverride: field.conditionalRuleOverride ?? null,
    isVariantOption: field.isVariantOption,
  };
}

export function toTemplateFieldInput(draft: TemplateFieldDraft, index: number): TemplateFieldInput {
  return {
    attributeId: draft.attributeId,
    section: draft.section,
    isRequired: draft.isRequired,
    sortOrder: index + 1,
    defaultValue: draft.defaultValue ?? null,
    labelOverride: draft.labelOverride?.trim() || null,
    unitIdOverride: draft.unitIdOverride || null,
    optionsOverride: draft.optionsOverride ?? null,
    conditionalRuleOverride: draft.conditionalRuleOverride ?? null,
    isVariantOption: draft.isVariantOption,
  };
}

export function toResolvedFieldFromDraft(
  draft: TemplateFieldDraft,
  index: number,
  unitSymbols: ReadonlyMap<string, string>,
  templateId = '00000000-0000-0000-0000-000000000000',
): ResolvedProductFieldDto {
  const dto: TemplateFieldDto = {
    id: draft.attributeId,
    templateId,
    attributeId: draft.attributeId,
    section: draft.section,
    isRequired: draft.isRequired,
    sortOrder: index + 1,
    defaultValue: draft.defaultValue ?? null,
    labelOverride: draft.labelOverride?.trim() || null,
    unitIdOverride: draft.unitIdOverride || null,
    optionsOverride: draft.optionsOverride ?? null,
    conditionalRuleOverride: draft.conditionalRuleOverride ?? null,
    isVariantOption: draft.isVariantOption,
    attribute: draft.attribute,
  };
  return toResolvedFieldFromTemplate(dto, unitSymbols, null);
}

function DefaultValueControl({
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

export function TemplateFieldRow({
  draft,
  index,
  total,
  units,
  availableAttributes,
  disabled = false,
  onPatch,
  onMove,
  onRemove,
}: {
  draft: TemplateFieldDraft;
  index: number;
  total: number;
  units: readonly MasterUnitDto[];
  availableAttributes: readonly MasterAttributeDto[];
  disabled?: boolean;
  onPatch: (patch: Partial<TemplateFieldDraft>) => void;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
}) {
  const { attribute } = draft;
  const effectiveLabel = draft.labelOverride?.trim() || attribute.name;
  const needsOptions = attribute.valueType === 'select' || attribute.valueType === 'multi_select';
  const activeRule = draft.conditionalRuleOverride ?? attribute.conditionalRule ?? null;

  return (
    <div className="space-y-2.5 rounded-lg border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-medium text-slate-900">{effectiveLabel}</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
              {attribute.valueType}
            </span>
            {activeRule && (
              <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                if {activeRule.dependsOnAttributeSlug}
              </span>
            )}
          </div>
          <p className="font-mono text-[11px] text-slate-400">{attribute.slug}</p>
        </div>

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
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-12 sm:items-center">
        <div className="sm:col-span-3">
          <select
            aria-label={`Section for ${effectiveLabel}`}
            disabled={disabled}
            value={draft.section}
            onChange={(e) => onPatch({ section: e.target.value as TemplateFieldSection })}
            className={fieldInputClass(false)}
          >
            <option value="essential">Essential</option>
            <option value="additional">Additional (Collapsed)</option>
          </select>
        </div>

        <label className="flex items-center gap-1.5 text-xs text-slate-700 sm:col-span-2">
          <input
            type="checkbox"
            disabled={disabled}
            checked={draft.isRequired}
            onChange={(e) => onPatch({ isRequired: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600"
          />
          Required
        </label>

        <label className="flex items-center gap-1.5 text-xs text-slate-700 sm:col-span-2">
          <input
            type="checkbox"
            disabled={disabled}
            checked={draft.isVariantOption}
            onChange={(e) => onPatch({ isVariantOption: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600"
          />
          Variant opt
        </label>

        <div className="sm:col-span-5">
          <DefaultValueControl
            draft={draft}
            disabled={disabled}
            onChange={(defaultValue) => onPatch({ defaultValue })}
          />
        </div>
      </div>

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
    </div>
  );
}
