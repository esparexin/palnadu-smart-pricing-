'use client';

import React, { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { PASSWORD_POLICY, validateNewPassword } from '@palnadu/contracts';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { SmartQuoteBrandMark } from '@palnadu/ui/smartquote-brand-mark';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError('Missing password reset token. Please request a new reset link.');
      return;
    }
    const issue = validateNewPassword(newPassword);
    if (issue) {
      setError(issue);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.resetPassword({ token, newPassword });
      setSuccessMessage(res.message);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to reset password. Link may be expired.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (successMessage) {
    return (
      <div
        role="status"
        className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 space-y-3"
      >
        <p className="font-medium">{successMessage}</p>
        <a href="/login" className="inline-block font-semibold text-emerald-800 hover:underline">
          Sign In Now &rarr;
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}
      <div>
        <div className="flex items-center justify-between">
          <label htmlFor="new-pwd" className="block text-sm font-medium text-slate-700">
            New Password ({PASSWORD_POLICY.MIN_LENGTH}–{PASSWORD_POLICY.MAX_LENGTH} chars)
          </label>
          <button
            type="button"
            onClick={() => setShowPasswords((p) => !p)}
            className="text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            {showPasswords ? 'Hide' : 'Show'}
          </button>
        </div>
        <input
          id="new-pwd"
          type={showPasswords ? 'text' : 'password'}
          autoComplete="new-password"
          required
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          disabled={submitting}
          className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-600 focus:outline-none"
        />
      </div>
      <div>
        <label htmlFor="confirm-pwd" className="block text-sm font-medium text-slate-700">
          Confirm New Password
        </label>
        <input
          id="confirm-pwd"
          type={showPasswords ? 'text' : 'password'}
          autoComplete="new-password"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={submitting}
          className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-600 focus:outline-none"
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="touch-target w-full justify-center rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-sm text-white hover:bg-emerald-800 disabled:opacity-60"
      >
        {submitting ? 'Updating Password...' : 'Set New Password'}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <SmartQuotePageShell>
      <div className="flex items-center justify-center px-4 py-12 sm:px-6">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center text-center">
            <a href="/">
              <SmartQuoteBrandMark />
            </a>
            <h1 className="mt-5 font-bold text-2xl text-slate-900 tracking-tight">
              Choose a New Password
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Setting a new password will sign out any active sessions.
            </p>
          </div>
          <Suspense fallback={<p className="text-center text-sm text-slate-500">Loading...</p>}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </div>
    </SmartQuotePageShell>
  );
}
