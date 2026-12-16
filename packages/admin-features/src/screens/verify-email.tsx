'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { SmartQuoteBrandMark } from '@palnadu/ui/smartquote-brand-mark';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';

function VerifyEmailBody() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const [status, setStatus] = useState<'loading' | 'verified' | 'error'>(
    token ? 'loading' : 'error',
  );
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Missing verification token in link.',
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiClient
      .verifyEmail({ token })
      .then(() => {
        if (!active) return;
        setStatus('verified');
        setMessage('Your email address has been verified.');
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(
          err instanceof ApiClientError ? err.message : 'Verification link is invalid or expired.',
        );
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="space-y-4 text-center">
      {status === 'loading' && (
        <p role="status" className="text-sm text-slate-600">
          {message}
        </p>
      )}
      {status === 'verified' && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          {message}
        </div>
      )}
      {status === 'error' && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {message}
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-3 pt-2">
        <a
          href="/admin"
          className="touch-target rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-sm text-white hover:bg-emerald-800"
        >
          Go to Dashboard
        </a>
        <a
          href="/login"
          className="touch-target rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-semibold text-sm text-slate-800 hover:bg-slate-50"
        >
          Shop Owner Sign In
        </a>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <SmartQuotePageShell>
      <div className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center text-center">
            <a href="/">
              <SmartQuoteBrandMark />
            </a>
            <h1 className="mt-5 font-bold text-2xl text-slate-900 tracking-tight">
              Email Verification
            </h1>
          </div>
          <Suspense fallback={<p className="text-center text-sm text-slate-500">Verifying...</p>}>
            <VerifyEmailBody />
          </Suspense>
        </div>
      </div>
    </SmartQuotePageShell>
  );
}
