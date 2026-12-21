'use client';

import React from 'react';
import {
  MASTER_ATTRIBUTE_VALUE_TYPE_LABELS,
  type MasterAttributeDto,
  type MasterAttributeValueType,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import {
  EMPTY_ATTRIBUTE_DRAFT,
  findDuplicateAttribute,
  toMasterAttributePayload,
  validateAttributeDraft,
  type AttributeDraft,
} from './attribute-draft-helpers';
import { AttributeMetadataControls } from './attribute-metadata-controls';
import { ConditionalRuleEditor } from './conditional-rule-editor';

export {
  EMPTY_ATTRIBUTE_DRAFT,
  findDuplicateAttribute,
  toMasterAttributePayload,
  validateAttributeDraft,
  type AttributeDraft,
};

const VALUE_TYPES = Object.keys(MASTER_ATTRIBUTE_VALUE_TYPE_LABELS) as MasterAttributeValueType[];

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

      <AttributeMetadataControls
        idPrefix={idPrefix}
        draft={draft}
        disabled={disabled}
        onChange={onChange}
      />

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
