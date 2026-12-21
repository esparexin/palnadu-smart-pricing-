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
import { AttributeValueOptionsFields } from './attribute-options-fields';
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

      <AttributeValueOptionsFields
        idPrefix={idPrefix}
        valueType={draft.valueType}
        unitId={draft.unitId}
        optionsCsv={draft.optionsCsv}
        units={units}
        disabled={disabled}
        optionsError={optionsError}
        onUnitChange={(unitId) => onChange({ unitId })}
        onOptionsChange={(optionsCsv) => onChange({ optionsCsv })}
      />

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
