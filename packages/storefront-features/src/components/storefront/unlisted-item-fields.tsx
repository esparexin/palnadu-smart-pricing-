'use client';

import React from 'react';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';

export type UnlistedValues = { name: string; quantity: string };

interface UnlistedItemFieldsProps {
  values: UnlistedValues;
  model: string;
  unit: string;
  specs: string;
  getError: (field: keyof UnlistedValues) => string | null;
  onFieldChange: (field: keyof UnlistedValues, nextValues: UnlistedValues) => void;
  onFieldBlur: (field: keyof UnlistedValues, values: UnlistedValues) => void;
  onNameChange: (v: string) => void;
  onModelChange: (v: string) => void;
  onQuantityChange: (v: string) => void;
  onUnitChange: (v: string) => void;
  onSpecsChange: (v: string) => void;
}

export function UnlistedItemFields({
  values,
  model,
  unit,
  specs,
  getError,
  onFieldChange,
  onFieldBlur,
  onNameChange,
  onModelChange,
  onQuantityChange,
  onUnitChange,
  onSpecsChange,
}: UnlistedItemFieldsProps) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <FormField id="unlisted-name" label="Item name" required error={getError('name')}>
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              required
              maxLength={200}
              value={values.name}
              onChange={(e) => {
                const next = e.target.value;
                onNameChange(next);
                onFieldChange('name', { ...values, name: next });
              }}
              onBlur={() => onFieldBlur('name', values)}
              placeholder="e.g. Hikvision 16CH NVR"
              className={fieldInputClass(Boolean(getError('name')), 'blue')}
            />
          )}
        </FormField>
      </div>

      <FormField id="unlisted-model" label="Model (optional)">
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            maxLength={100}
            value={model}
            onChange={(e) => onModelChange(e.target.value)}
            placeholder="e.g. DS-7616NI-Q2"
            className={fieldInputClass(false, 'blue')}
          />
        )}
      </FormField>

      <div className="grid grid-cols-2 gap-2">
        <FormField id="unlisted-qty" label="Qty" required error={getError('quantity')}>
          {(controlProps) => (
            <input
              {...controlProps}
              type="number"
              min={1}
              required
              value={values.quantity}
              onChange={(e) => {
                const next = e.target.value;
                onQuantityChange(next);
                onFieldChange('quantity', { ...values, quantity: next });
              }}
              onBlur={() => onFieldBlur('quantity', values)}
              className={fieldInputClass(Boolean(getError('quantity')), 'blue')}
            />
          )}
        </FormField>
        <FormField id="unlisted-unit" label="Unit">
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              maxLength={50}
              value={unit}
              onChange={(e) => onUnitChange(e.target.value)}
              className={fieldInputClass(false, 'blue')}
            />
          )}
        </FormField>
      </div>

      <div className="sm:col-span-2">
        <FormField id="unlisted-specs" label="Notes (optional)">
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              maxLength={500}
              value={specs}
              onChange={(e) => onSpecsChange(e.target.value)}
              placeholder="Brand, size, or specs"
              className={fieldInputClass(false, 'blue')}
            />
          )}
        </FormField>
      </div>
    </div>
  );
}
