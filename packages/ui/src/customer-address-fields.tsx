'use client';

import React from 'react';
import type { CustomerAddressDraft } from '@palnadu/contracts';
import { fieldInputClass, FormField } from './form-field';

export interface CustomerAddressFieldsProps {
  idPrefix: string;
  value: CustomerAddressDraft;
  errors?: Partial<Record<keyof CustomerAddressDraft, string>>;
  disabled?: boolean;
  onChange: (next: CustomerAddressDraft) => void;
}

const INPUT_TONE = 'blue' as const;

interface AddressFieldSpec {
  key: keyof CustomerAddressDraft;
  suffix: string;
  label: string;
  required?: boolean;
  autoComplete?: string;
  maxLength: number;
  placeholder: string;
  fullWidth?: boolean;
}

const ADDRESS_FIELD_SPECS: AddressFieldSpec[] = [
  {
    key: 'line1',
    suffix: 'line1',
    label: 'Street / Site Address Line 1',
    required: true,
    autoComplete: 'address-line1',
    maxLength: 200,
    placeholder: 'Building, plot no., street or project site',
    fullWidth: true,
  },
  {
    key: 'line2',
    suffix: 'line2',
    label: 'Address Line 2 (optional)',
    autoComplete: 'address-line2',
    maxLength: 200,
    placeholder: 'Area, locality, floor or phase',
  },
  {
    key: 'landmark',
    suffix: 'landmark',
    label: 'Landmark (optional)',
    maxLength: 200,
    placeholder: 'Near junction, school, industrial gate',
  },
  {
    key: 'city',
    suffix: 'city',
    label: 'City / Town',
    required: true,
    autoComplete: 'address-level2',
    maxLength: 100,
    placeholder: 'e.g. Guntur',
  },
  {
    key: 'state',
    suffix: 'state',
    label: 'State',
    required: true,
    autoComplete: 'address-level1',
    maxLength: 100,
    placeholder: 'e.g. Andhra Pradesh',
  },
  {
    key: 'postalCode',
    suffix: 'postal',
    label: 'Postal / PIN Code',
    required: true,
    autoComplete: 'postal-code',
    maxLength: 20,
    placeholder: 'e.g. 522001',
  },
  {
    key: 'country',
    suffix: 'country',
    label: 'Country',
    autoComplete: 'country-name',
    maxLength: 100,
    placeholder: 'India',
  },
];

export function CustomerAddressFields({
  idPrefix,
  value,
  errors = {},
  disabled = false,
  onChange,
}: CustomerAddressFieldsProps) {
  const update = (field: keyof CustomerAddressDraft, nextVal: string) =>
    onChange({ ...value, [field]: nextVal });

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {ADDRESS_FIELD_SPECS.map((spec) => (
        <div key={spec.key} className={spec.fullWidth ? 'sm:col-span-2' : undefined}>
          <FormField
            id={`${idPrefix}-${spec.suffix}`}
            label={spec.label}
            required={spec.required}
            error={errors[spec.key] ?? null}
          >
            {(props) => (
              <input
                {...props}
                type="text"
                autoComplete={spec.autoComplete}
                maxLength={spec.maxLength}
                disabled={disabled}
                value={value[spec.key]}
                onChange={(e) => update(spec.key, e.target.value)}
                placeholder={spec.placeholder}
                className={fieldInputClass(Boolean(errors[spec.key]), INPUT_TONE)}
              />
            )}
          </FormField>
        </div>
      ))}
    </div>
  );
}
