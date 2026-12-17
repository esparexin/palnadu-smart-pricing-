'use client';

import React, { Suspense } from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { ResetPinOtpFlow } from '../components/admin/reset-pin-otp-form';

export default function ForgotPasswordPage() {
  return (
    <SmartQuotePageShell>
      <div className="flex items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-md space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Reset Your 6-Digit PIN
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Verify your email with a 6-digit code to set a new PIN.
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
