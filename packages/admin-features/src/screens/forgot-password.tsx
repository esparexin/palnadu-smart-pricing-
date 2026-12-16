'use client';

import React, { Suspense } from 'react';
import { SmartQuoteBrandMark } from '@palnadu/ui/smartquote-brand-mark';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { ResetPinOtpFlow } from '../components/admin/reset-pin-otp-form';

export default function ForgotPasswordPage() {
  return (
    <SmartQuotePageShell>
      <div className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center text-center">
            <a href="/">
              <SmartQuoteBrandMark />
            </a>
            <h1 className="mt-5 font-bold text-2xl text-slate-900 tracking-tight">
              Reset Your 6-Digit PIN
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Verify your email via a 6-digit OTP to unlock your account and set a new PIN.
            </p>
          </div>
          <Suspense
            fallback={<div className="py-4 text-center text-sm text-slate-500">Loading...</div>}
          >
            <ResetPinOtpFlow />
          </Suspense>
          <p className="border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
            Remembered your PIN?{' '}
            <a href="/login" className="font-semibold text-emerald-700 hover:underline">
              Back to Sign In
            </a>
          </p>
        </div>
      </div>
    </SmartQuotePageShell>
  );
}
