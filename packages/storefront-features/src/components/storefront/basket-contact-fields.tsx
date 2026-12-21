'use client';

import React from 'react';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import type { BasketValues } from './basket-submission-validators';

interface BasketContactFieldsProps {
  values: BasketValues;
  isSubmitting: boolean;
  showContactInputs?: boolean;
  getError: (field: keyof BasketValues) => string | null;
  onFieldChange: (field: keyof BasketValues, nextValues: BasketValues) => void;
  onFieldBlur: (field: keyof BasketValues, values: BasketValues) => void;
  onNameChange: (val: string) => void;
  onEmailChange: (val: string) => void;
  onPhoneChange: (val: string) => void;
  onNotesChange: (val: string) => void;
}

export function BasketContactFields({
  values,
  isSubmitting,
  showContactInputs = true,
  getError,
  onFieldChange,
  onFieldBlur,
  onNameChange,
  onEmailChange,
  onPhoneChange,
  onNotesChange,
}: BasketContactFieldsProps) {
  return (
    <>
      {showContactInputs && (
        <>
          <FormField
            id="customerName"
            label="Name or company"
            required
            error={getError('customerName')}
          >
            {(controlProps) => (
              <input
                {...controlProps}
                type="text"
                autoComplete="name"
                value={values.customerName}
                disabled={isSubmitting}
                onChange={(e) => {
                  const next = e.target.value;
                  onNameChange(next);
                  onFieldChange('customerName', { ...values, customerName: next });
                }}
                onBlur={() => onFieldBlur('customerName', values)}
                placeholder="e.g. Ravi Kumar or Sri Balaji Enterprises"
                required
                className={fieldInputClass(Boolean(getError('customerName')), 'blue')}
              />
            )}
          </FormField>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField
              id="customerEmail"
              label="Email (optional)"
              error={getError('customerEmail')}
            >
              {(controlProps) => (
                <input
                  {...controlProps}
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  autoCapitalize="none"
                  value={values.customerEmail}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    const next = e.target.value;
                    onEmailChange(next);
                    onFieldChange('customerEmail', { ...values, customerEmail: next });
                  }}
                  onBlur={() => onFieldBlur('customerEmail', values)}
                  placeholder="name@company.com"
                  className={fieldInputClass(Boolean(getError('customerEmail')), 'blue')}
                />
              )}
            </FormField>

            <FormField
              id="customerPhone"
              label="Phone (optional)"
              error={getError('customerPhone')}
            >
              {(controlProps) => (
                <input
                  {...controlProps}
                  type="tel"
                  autoComplete="tel"
                  value={values.customerPhone}
                  disabled={isSubmitting}
                  onChange={(e) => {
                    const next = e.target.value;
                    onPhoneChange(next);
                    onFieldChange('customerPhone', { ...values, customerPhone: next });
                  }}
                  onBlur={() => onFieldBlur('customerPhone', values)}
                  placeholder="+91 98765 43210"
                  className={fieldInputClass(Boolean(getError('customerPhone')), 'blue')}
                />
              )}
            </FormField>
          </div>
        </>
      )}

      <FormField id="customerNotes" label="Notes (optional)" error={getError('customerNotes')}>
        {(controlProps) => (
          <textarea
            {...controlProps}
            rows={2}
            value={values.customerNotes}
            disabled={isSubmitting}
            onChange={(e) => {
              const next = e.target.value;
              onNotesChange(next);
              onFieldChange('customerNotes', { ...values, customerNotes: next });
            }}
            onBlur={() => onFieldBlur('customerNotes', values)}
            placeholder="Delivery city, GSTIN, or special requirements"
            maxLength={940}
            className={fieldInputClass(Boolean(getError('customerNotes')), 'blue')}
          />
        )}
      </FormField>
    </>
  );
}
