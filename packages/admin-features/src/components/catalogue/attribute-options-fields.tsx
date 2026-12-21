'use client';

import React from 'react';
import type { MasterUnitDto } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';

export function AttributeValueOptionsFields({
  idPrefix,
  valueType,
  unitId,
  optionsCsv,
  units,
  disabled,
  optionsError,
  onUnitChange,
  onOptionsChange,
}: {
  idPrefix: string;
  valueType: string;
  unitId: string;
  optionsCsv: string;
  units: readonly MasterUnitDto[];
  disabled: boolean;
  optionsError?: string | null;
  onUnitChange: (unitId: string) => void;
  onOptionsChange: (optionsCsv: string) => void;
}) {
  const needsOptions = valueType === 'select' || valueType === 'multi_select';
  return (
    <>
      {valueType === 'number' && units.length > 0 && (
        <FormField id={`${idPrefix}-unit`} label="Unit (optional)">
          {(controlProps) => (
            <select
              {...controlProps}
              disabled={disabled}
              value={unitId}
              onChange={(e) => onUnitChange(e.target.value)}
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
              value={optionsCsv}
              onChange={(e) => onOptionsChange(e.target.value)}
              placeholder="e.g. 2MP, 4MP, 8MP"
              className={fieldInputClass(Boolean(optionsError))}
            />
          )}
        </FormField>
      )}
    </>
  );
}
