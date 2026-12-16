'use client';

import React, { useState } from 'react';
import { PIN_POLICY } from '@palnadu/contracts';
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
          disabled={disabled}
          className={`block w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-16 text-slate-900 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 sm:text-sm disabled:bg-slate-100 ${attrs.extraClass}`}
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
      {helperText && <p className="mt-1 text-[11px] text-slate-500">{helperText}</p>}
    </div>
  );
}
