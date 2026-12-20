'use client';

import React from 'react';
import { FieldError, fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { CredentialPinInput } from './credential-pin-input';
import {
  OWNER_REGISTER_FIELD_IDS,
  OWNER_REGISTER_VALIDATORS,
  type RegisterValues,
} from './owner-register-validation';

export { OWNER_REGISTER_FIELD_IDS, OWNER_REGISTER_VALIDATORS, type RegisterValues };

export function OwnerIdentityFields({
  name,
  email,
  pin,
  submitting,
  nameError,
  emailError,
  pinError,
  onNameChange,
  onEmailChange,
  onPinChange,
  onBlur,
}: {
  name: string;
  email: string;
  pin: string;
  submitting: boolean;
  nameError: string | null;
  emailError: string | null;
  pinError: string | null;
  onNameChange: (val: string) => void;
  onEmailChange: (val: string) => void;
  onPinChange: (val: string) => void;
  onBlur: (field: 'name' | 'email' | 'pin') => void;
}) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField id="owner-name" label="Owner Full Name" required error={nameError}>
          {(controlProps) => (
            <input
              {...controlProps}
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              onBlur={() => onBlur('name')}
              disabled={submitting}
              className={fieldInputClass(Boolean(nameError))}
            />
          )}
        </FormField>

        <FormField id="owner-email" label="Business Email" required error={emailError}>
          {(controlProps) => (
            <input
              {...controlProps}
              type="email"
              autoComplete="email"
              spellCheck={false}
              autoCapitalize="none"
              required
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              onBlur={() => onBlur('email')}
              disabled={submitting}
              className={fieldInputClass(Boolean(emailError))}
            />
          )}
        </FormField>
      </div>
      <CredentialPinInput
        id="owner-pin"
        name="pin"
        label="6-Digit Security PIN"
        value={pin}
        onChange={onPinChange}
        onBlur={() => onBlur('pin')}
        error={pinError}
        autoComplete="new-password"
        disabled={submitting}
        helperText="Choose 6 digits (avoid repeated or sequential numbers like 111111 or 123456)."
      />
    </>
  );
}

export function OwnerTermsCheckbox({
  acceptTerms,
  error,
  submitting,
  onChange,
}: {
  acceptTerms: boolean;
  error: string | null;
  submitting: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div>
      <label className="flex items-start gap-2.5 pt-1 text-xs text-slate-700">
        <input
          id="owner-accept-terms"
          type="checkbox"
          checked={acceptTerms}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'owner-accept-terms-error' : undefined}
          onChange={(e) => onChange(e.target.checked)}
          disabled={submitting}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700"
        />
        <span>
          I agree to the{' '}
          <a href="/terms" className="font-semibold text-emerald-700 underline">
            Terms &amp; Conditions
          </a>{' '}
          and{' '}
          <a href="/privacy" className="font-semibold text-emerald-700 underline">
            Privacy Policy
          </a>
          .
        </span>
      </label>
      <FieldError id="owner-accept-terms-error" error={error} />
    </div>
  );
}
