'use client';

import React from 'react';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';

export function ProductNameModelInputs({
  name,
  onNameChange,
  model,
  onModelChange,
  disabled,
}: {
  name: string;
  onNameChange: (val: string) => void;
  model: string;
  onModelChange: (model: string, sku: string) => void;
  disabled: boolean;
}) {
  return (
    <>
      <FormField id="p-name" label="Product Name" required>
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            required
            disabled={disabled}
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="e.g. 4MP Fixed Dome Camera"
            className={fieldInputClass(false)}
          />
        )}
      </FormField>

      <FormField id="p-model" label="Model No">
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            disabled={disabled}
            value={model}
            onChange={(e) => onModelChange(e.target.value, '')}
            placeholder="e.g. CP-URC-DC24PL2"
            className={fieldInputClass(false)}
          />
        )}
      </FormField>
    </>
  );
}
