'use client';

import React from 'react';
import { PIN_POLICY } from '@palnadu/contracts';
import { sanitizeCredentialInput } from './credential-form-config';
import { CredentialPinInput } from './credential-pin-input';

export function ResetPinOtpConfirmStep({
  otp,
  onOtpChange,
  newPin,
  onNewPinChange,
  confirmPin,
  onConfirmPinChange,
  submitting,
  onSubmit,
  onChangeEmail,
}: {
  otp: string;
  onOtpChange: (v: string) => void;
  newPin: string;
  onNewPinChange: (v: string) => void;
  confirmPin: string;
  onConfirmPinChange: (v: string) => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onChangeEmail: () => void;
}) {
  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="otp-code" className="block text-sm font-medium text-slate-700">
          6-Digit Verification OTP
        </label>
        <input
          id="otp-code"
          type="text"
          inputMode="numeric"
          pattern="\d{6}"
          maxLength={PIN_POLICY.OTP_LENGTH}
          required
          value={otp}
          onChange={(e) => onOtpChange(sanitizeCredentialInput(e.target.value, true))}
          placeholder="123456"
          disabled={submitting}
          className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm tracking-[0.25em] shadow-sm focus:border-emerald-600 focus:outline-none"
        />
      </div>
      <CredentialPinInput
        id="new-pin"
        name="newPin"
        label="New 6-Digit PIN"
        value={newPin}
        onChange={onNewPinChange}
        autoComplete="new-password"
        disabled={submitting}
      />
      <CredentialPinInput
        id="confirm-pin"
        name="confirmPin"
        label="Confirm New 6-Digit PIN"
        value={confirmPin}
        onChange={onConfirmPinChange}
        autoComplete="new-password"
        disabled={submitting}
      />
      <button
        type="submit"
        disabled={submitting}
        className="touch-target w-full justify-center rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-sm text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {submitting ? 'Verifying OTP & Updating PIN...' : 'Verify OTP & Reset PIN'}
      </button>
      <button
        type="button"
        onClick={onChangeEmail}
        className="w-full text-center text-xs font-medium text-slate-600 hover:underline"
      >
        Change email or resend OTP
      </button>
    </form>
  );
}
