'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PIN_POLICY, type AuthPortal } from '@palnadu/contracts';
import { ApiClientError } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../../context/auth-context';
import { LOGIN_CREDENTIAL_CONFIG, validateLoginInputs } from './credential-form-config';
import { CredentialPinInput } from './credential-pin-input';

export function PortalLoginForm({ portal }: { portal?: AuthPortal }) {
  const router = useRouter();
  const { login, isAuthenticated, isLoading } = useAuth();
  const { notify } = useNotification();
  const [email, setEmail] = useState('');
  const [credential, setCredential] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAdmin = portal === 'platform_admin';
  const labels = isAdmin ? LOGIN_CREDENTIAL_CONFIG.password : LOGIN_CREDENTIAL_CONFIG.pin;
  const resetHref = email.trim()
    ? `/forgot-password?email=${encodeURIComponent(email.trim())}`
    : '/forgot-password';
  const submitLabel = isLocked
    ? 'Login Locked — Reset PIN Above'
    : isSubmitting
      ? 'Signing In...'
      : 'Sign In';

  useEffect(() => {
    if (!isLoading && isAuthenticated) router.replace('/admin');
  }, [isLoading, isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    const trimmedEmail = email.trim();
    const issue = validateLoginInputs(trimmedEmail, credential, isAdmin);
    if (issue) return setErrorMessage(issue);

    setIsSubmitting(true);
    try {
      const creds = isAdmin ? { password: credential } : { pin: credential };
      await login({ email: trimmedEmail, ...creds, ...(portal ? { portal } : {}) });
      notify({
        type: 'success',
        message: 'Signed in successfully. Welcome to your SmartQuote dashboard.',
      });
      router.push('/admin');
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.code === 'ACCOUNT_LOCKED') setIsLocked(true);
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Unable to connect to the authentication service. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {errorMessage && (
        <div
          role="alert"
          aria-live="assertive"
          className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-red-800 text-sm font-medium space-y-2.5"
        >
          <p>{errorMessage}</p>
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

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="email" className="block font-medium text-sm text-slate-700">
            Email Address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            spellCheck={false}
            autoCapitalize="none"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@yourshop.com"
            disabled={isSubmitting}
            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-slate-900 shadow-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 sm:text-sm disabled:bg-slate-100"
          />
        </div>
        <CredentialPinInput
          id="pin-credential"
          name={labels.name}
          label={labels.field}
          value={credential}
          onChange={setCredential}
          isPin={!isAdmin}
          disabled={isSubmitting || isLocked}
          helperText={
            isAdmin
              ? undefined
              : `Max ${PIN_POLICY.MAX_FAILED_ATTEMPTS} failed attempts before temporary security lock.`
          }
          rightAction={
            <a href={resetHref} className="font-medium text-xs text-emerald-700 hover:underline">
              {labels.resetText}
            </a>
          }
        />
        <button
          type="submit"
          disabled={isSubmitting || isLocked}
          className="touch-target w-full justify-center rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
        >
          {submitLabel}
        </button>
      </form>
    </div>
  );
}
