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
      <div className="sm:col-span-2">
        <FormField
          id={`${idPrefix}-line1`}
          label="Street / Site Address Line 1"
          required
          error={errors.line1 ?? null}
        >
          {(props) => (
            <input
              {...props}
              type="text"
              autoComplete="address-line1"
              maxLength={200}
              disabled={disabled}
              value={value.line1}
              onChange={(e) => update('line1', e.target.value)}
              placeholder="Building, plot no., street or project site"
              className={fieldInputClass(Boolean(errors.line1), INPUT_TONE)}
            />
          )}
        </FormField>
      </div>

      <FormField
        id={`${idPrefix}-line2`}
        label="Address Line 2 (optional)"
        error={errors.line2 ?? null}
      >
        {(props) => (
          <input
            {...props}
            type="text"
            autoComplete="address-line2"
            maxLength={200}
            disabled={disabled}
            value={value.line2}
            onChange={(e) => update('line2', e.target.value)}
            placeholder="Area, locality, floor or phase"
            className={fieldInputClass(Boolean(errors.line2), INPUT_TONE)}
          />
        )}
      </FormField>

      <FormField
        id={`${idPrefix}-landmark`}
        label="Landmark (optional)"
        error={errors.landmark ?? null}
      >
        {(props) => (
          <input
            {...props}
            type="text"
            maxLength={200}
            disabled={disabled}
            value={value.landmark}
            onChange={(e) => update('landmark', e.target.value)}
            placeholder="Near junction, school, industrial gate"
            className={fieldInputClass(Boolean(errors.landmark), INPUT_TONE)}
          />
        )}
      </FormField>

      <FormField id={`${idPrefix}-city`} label="City / Town" required error={errors.city ?? null}>
        {(props) => (
          <input
            {...props}
            type="text"
            autoComplete="address-level2"
            maxLength={100}
            disabled={disabled}
            value={value.city}
            onChange={(e) => update('city', e.target.value)}
            placeholder="e.g. Guntur"
            className={fieldInputClass(Boolean(errors.city), INPUT_TONE)}
          />
        )}
      </FormField>

      <FormField id={`${idPrefix}-state`} label="State" required error={errors.state ?? null}>
        {(props) => (
          <input
            {...props}
            type="text"
            autoComplete="address-level1"
            maxLength={100}
            disabled={disabled}
            value={value.state}
            onChange={(e) => update('state', e.target.value)}
            placeholder="e.g. Andhra Pradesh"
            className={fieldInputClass(Boolean(errors.state), INPUT_TONE)}
          />
        )}
      </FormField>

      <FormField
        id={`${idPrefix}-postal`}
        label="Postal / PIN Code"
        required
        error={errors.postalCode ?? null}
      >
        {(props) => (
          <input
            {...props}
            type="text"
            autoComplete="postal-code"
            maxLength={20}
            disabled={disabled}
            value={value.postalCode}
            onChange={(e) => update('postalCode', e.target.value)}
            placeholder="e.g. 522001"
            className={fieldInputClass(Boolean(errors.postalCode), INPUT_TONE)}
          />
        )}
      </FormField>

      <FormField id={`${idPrefix}-country`} label="Country" error={errors.country ?? null}>
        {(props) => (
          <input
            {...props}
            type="text"
            autoComplete="country-name"
            maxLength={100}
            disabled={disabled}
            value={value.country}
            onChange={(e) => update('country', e.target.value)}
            placeholder="India"
            className={fieldInputClass(Boolean(errors.country), INPUT_TONE)}
          />
        )}
      </FormField>
    </div>
  );
}
