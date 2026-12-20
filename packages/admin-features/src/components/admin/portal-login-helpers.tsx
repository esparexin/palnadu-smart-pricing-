'use client';

import React from 'react';
import { PIN_POLICY } from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';

export type LoginValues = { email: string; credential: string };

export const LOGIN_FIELD_IDS = { email: 'email', credential: 'pin-credential' } as const;

export function buildLoginValidators(isAdmin: boolean) {
  return {
    email: (v: LoginValues) => {
      const trimmed = v.email.trim();
      if (!trimmed) return 'Email address is required.';
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? null : 'Enter a valid email address.';
    },
    credential: (v: LoginValues) => {
      if (!isAdmin && !/^\d{6}$/.test(v.credential)) {
        return `Enter your ${PIN_POLICY.LENGTH}-digit numeric PIN.`;
      }
      if (isAdmin && !v.credential) return 'Password is required.';
      return null;
    },
  };
}

export function PortalLoginAlerts({
  sessionExpiredReason,
  formError,
  isLocked,
  resetHref,
}: {
  sessionExpiredReason: boolean;
  formError: string | null;
  isLocked: boolean;
  resetHref: string;
}) {
  return (
    <>
      {sessionExpiredReason && !formError && (
        <InlineAlert
          tone="warning"
          message="Your session expired. Please sign in again to continue."
        />
      )}
      {formError && (
        <div className="space-y-2.5">
          <InlineAlert tone="error" message={formError} />
          {isLocked && (
            <a
              href={resetHref}
              className="touch-target inline-flex w-full items-center justify-center rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800"
            >
              Reset PIN with OTP Verification &rarr;
            </a>
          )}
        </div>
      )}
    </>
  );
}
