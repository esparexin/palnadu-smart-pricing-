'use client';

import React from 'react';
import {
  MASTER_ATTRIBUTE_VALUE_TYPE_LABELS,
  parseAttributeOptionsCsv,
  slugify,
  validateSlug,
  type MasterAttributeCreate,
  type MasterAttributeDto,
  type MasterAttributeValueType,
  type MasterConditionalRule,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { ConditionalRuleEditor } from './conditional-rule-editor';

export interface AttributeDraft {
  name: string;
  valueType: MasterAttributeValueType;
  unitId: string;
  optionsCsv: string;
  conditionalRule?: MasterConditionalRule | null;
}

export const EMPTY_ATTRIBUTE_DRAFT: AttributeDraft = {
  name: '',
  valueType: 'text',
  unitId: '',
  optionsCsv: '',
  conditionalRule: null,
};

const VALUE_TYPES = Object.keys(MASTER_ATTRIBUTE_VALUE_TYPE_LABELS) as MasterAttributeValueType[];

export function findDuplicateAttribute(
  attributes: readonly MasterAttributeDto[],
  rawName: string,
  excludeId?: string,
): MasterAttributeDto | undefined {
  const normName = rawName.trim().toLowerCase();
  const normSlug = slugify(rawName);
  if (!normName && !normSlug) return undefined;
  return attributes.find(
    (attr) =>
      attr.id !== excludeId &&
      (attr.name.trim().toLowerCase() === normName || (normSlug && attr.slug === normSlug)),
  );
}

export function validateAttributeDraft(
  draft: AttributeDraft,
  existing: readonly MasterAttributeDto[],
  excludeId?: string,
): { error: string | null; duplicate?: MasterAttributeDto } {
  const trimmed = draft.name.trim();
  if (!trimmed) return { error: 'Attribute name is required.' };
  const slug = slugify(trimmed);
  if (validateSlug(slug)) {
    return { error: 'Attribute name must include letters or numbers.' };
  }
  const duplicate = findDuplicateAttribute(existing, trimmed, excludeId);
  if (duplicate) {
    return { error: `"${duplicate.name}" already exists. Reuse it instead.`, duplicate };
  }
  if (
    (draft.valueType === 'select' || draft.valueType === 'multi_select') &&
    parseAttributeOptionsCsv(draft.optionsCsv).length === 0
  ) {
    return { error: 'Enter at least one option separated by commas.' };
  }
  return { error: null };
}

export function toMasterAttributePayload(draft: AttributeDraft): MasterAttributeCreate {
  const trimmed = draft.name.trim();
  const needsOptions = draft.valueType === 'select' || draft.valueType === 'multi_select';
  return {
    name: trimmed,
    slug: slugify(trimmed),
    valueType: draft.valueType,
    unitId: draft.valueType === 'number' && draft.unitId ? draft.unitId : null,
    allowMultiple: draft.valueType === 'multi_select',
    options: needsOptions ? parseAttributeOptionsCsv(draft.optionsCsv) : [],
    ...(draft.conditionalRule !== undefined ? { conditionalRule: draft.conditionalRule } : {}),
  };
}

export function AttributeFormFields({
  idPrefix,
  draft,
  onChange,
  units = [],
  availableAttributes = [],
  excludeAttributeId,
  disabled = false,
  autoFocus = false,
  nameError,
  optionsError,
}: {
  idPrefix: string;
  draft: AttributeDraft;
  onChange: (patch: Partial<AttributeDraft>) => void;
  units?: readonly MasterUnitDto[];
  availableAttributes?: readonly MasterAttributeDto[];
  excludeAttributeId?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  nameError?: string | null;
  optionsError?: string | null;
}) {
  const needsOptions = draft.valueType === 'select' || draft.valueType === 'multi_select';
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <FormField id={`${idPrefix}-name`} label="Attribute Name" required error={nameError}>
            {(controlProps) => (
              <input
                {...controlProps}
                autoFocus={autoFocus}
                type="text"
                required
                disabled={disabled}
                value={draft.name}
                onChange={(e) => onChange({ name: e.target.value })}
                placeholder="e.g. Resolution"
                className={fieldInputClass(Boolean(nameError))}
              />
            )}
          </FormField>
        </div>
        <FormField id={`${idPrefix}-type`} label="Field Type">
          {(controlProps) => (
            <select
              {...controlProps}
              disabled={disabled}
              value={draft.valueType}
              onChange={(e) => onChange({ valueType: e.target.value as MasterAttributeValueType })}
              className={fieldInputClass(false)}
            >
              {VALUE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {MASTER_ATTRIBUTE_VALUE_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          )}
        </FormField>
      </div>

      {draft.valueType === 'number' && units.length > 0 && (
        <FormField id={`${idPrefix}-unit`} label="Unit (optional)">
          {(controlProps) => (
            <select
              {...controlProps}
              disabled={disabled}
              value={draft.unitId}
              onChange={(e) => onChange({ unitId: e.target.value })}
              className={fieldInputClass(false)}
            >
              <option value="">None</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.symbol})
                </option>
              ))}
            </select>
          )}
        </FormField>
      )}

      {needsOptions && (
        <FormField
          id={`${idPrefix}-options`}
          label="Options (comma separated)"
          required
          error={optionsError}
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              required
              disabled={disabled}
              value={draft.optionsCsv}
              onChange={(e) => onChange({ optionsCsv: e.target.value })}
              placeholder="e.g. 2MP, 4MP, 8MP"
              className={fieldInputClass(Boolean(optionsError))}
            />
          )}
        </FormField>
      )}

      {availableAttributes.length > 0 && (
        <ConditionalRuleEditor
          rule={draft.conditionalRule ?? null}
          availableAttributes={availableAttributes}
          excludeAttributeId={excludeAttributeId}
          disabled={disabled}
          onChange={(conditionalRule) => onChange({ conditionalRule })}
        />
      )}
    </div>
  );
}
