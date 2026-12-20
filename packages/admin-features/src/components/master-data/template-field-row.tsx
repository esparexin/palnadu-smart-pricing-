'use client';

import React from 'react';
import type { MasterAttributeDto, MasterUnitDto, TemplateFieldSection } from '@palnadu/contracts';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { DefaultValueControl } from './template-default-value-control';
import { TemplateFieldAdvancedDetails, TemplateFieldRowActions } from './template-field-advanced';
import {
  createFieldDraftFromAttribute,
  toResolvedFieldFromDraft,
  toTemplateFieldDraft,
  toTemplateFieldInput,
  type TemplateFieldDraft,
} from './template-field-draft';

export {
  createFieldDraftFromAttribute,
  toResolvedFieldFromDraft,
  toTemplateFieldDraft,
  toTemplateFieldInput,
  type TemplateFieldDraft,
};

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

        <TemplateFieldRowActions
          effectiveLabel={effectiveLabel}
          index={index}
          total={total}
          disabled={disabled}
          onMove={onMove}
          onRemove={onRemove}
        />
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

      <TemplateFieldAdvancedDetails
        draft={draft}
        units={units}
        availableAttributes={availableAttributes}
        disabled={disabled}
        onPatch={onPatch}
      />
    </div>
  );
}
