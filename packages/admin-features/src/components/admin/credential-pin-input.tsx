'use client';

import React, { useState } from 'react';
import { PIN_POLICY } from '@palnadu/contracts';
import { buildFieldDescribedBy, FieldError, fieldInputClass } from '@palnadu/ui/form-field';
import { sanitizeCredentialInput } from './credential-form-config';

function resolveInputAttrs(isPin: boolean, minLength?: number, maxLength?: number) {
  if (isPin) {
    return {
      inputMode: 'numeric' as const,
      pattern: '\\d{6}',
      minLength: minLength ?? PIN_POLICY.LENGTH,
      maxLength: maxLength ?? PIN_POLICY.LENGTH,
      placeholder: '••••••',
      extraClass: 'font-mono tracking-[0.3em]',
    };
  }
  return {
    inputMode: 'text' as const,
    pattern: undefined,
    minLength,
    maxLength,
    placeholder: undefined,
    extraClass: '',
  };
}

export function CredentialPinInput({
  id = 'pin-credential',
  name = 'pin',
  label = '6-Digit Security PIN',
  value,
  onChange,
  onBlur,
  error,
  isPin = true,
  minLength,
  maxLength,
  autoComplete = 'current-password',
  disabled = false,
  helperText,
  rightAction,
}: {
  id?: string;
  name?: string;
  label?: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string | null;
  isPin?: boolean;
  minLength?: number;
  maxLength?: number;
  autoComplete?: string;
  disabled?: boolean;
  helperText?: string;
  rightAction?: React.ReactNode;
}) {
  const [visible, setVisible] = useState(false);
  const attrs = resolveInputAttrs(isPin, minLength, maxLength);
  const hasError = Boolean(error);
  const describedBy = buildFieldDescribedBy(id, Boolean(helperText), hasError);

  return (
    <div>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="block font-medium text-sm text-slate-700">
          {label}
        </label>
        {rightAction}
      </div>
      <div className="relative mt-1">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          inputMode={attrs.inputMode}
          pattern={attrs.pattern}
          minLength={attrs.minLength}
          maxLength={attrs.maxLength}
          placeholder={attrs.placeholder}
          autoComplete={autoComplete}
          required
          value={value}
          onChange={(e) => onChange(sanitizeCredentialInput(e.target.value, isPin))}
          onBlur={onBlur}
          disabled={disabled}
          aria-invalid={hasError}
          aria-describedby={describedBy}
          className={fieldInputClass(hasError, 'emerald', `pr-16 ${attrs.extraClass}`)}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-pressed={visible}
          className="touch-target absolute inset-y-0 right-0 flex items-center pr-3 font-medium text-xs text-slate-600 hover:text-slate-900"
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {helperText && (
        <p id={`${id}-help`} className="mt-1 text-[11px] text-slate-500">
          {helperText}
        </p>
      )}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}
