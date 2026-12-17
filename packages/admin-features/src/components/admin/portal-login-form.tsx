'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PIN_POLICY, type AuthPortal } from '@palnadu/contracts';
import { ApiClientError } from '@palnadu/api-client';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { useFormValidation } from '@palnadu/ui/use-form-validation';
import { useAuth } from '../../context/auth-context';
import { LOGIN_CREDENTIAL_CONFIG } from './credential-form-config';
import { CredentialPinInput } from './credential-pin-input';

type LoginValues = { email: string; credential: string };
const FIELD_IDS = { email: 'email', credential: 'pin-credential' } as const;

export function PortalLoginForm({ portal }: { portal?: AuthPortal }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAuthenticated, isLoading } = useAuth();
  const { notify } = useNotification();
  const [email, setEmail] = useState('');
  const [credential, setCredential] = useState('');
  const [isLocked, setIsLocked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const sessionExpiredReason = searchParams.get('reason') === 'session_expired';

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

  const validators = useMemo(
    () => ({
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
    }),
    [isAdmin],
  );

  const validation = useFormValidation<LoginValues, 'email' | 'credential'>({
    validators,
    fieldIds: FIELD_IDS,
  });

  useEffect(() => {
    if (!isLoading && isAuthenticated) router.replace('/admin');
  }, [isLoading, isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!validation.validateForm({ email: trimmedEmail, credential })) return;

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
        validation.applyServerError(err, err.message);
      } else {
        validation.setFormError(
          'Unable to connect to the authentication service. Please try again.',
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {sessionExpiredReason && !validation.formError && (
        <InlineAlert
          tone="warning"
          message="Your session expired. Please sign in again to continue."
        />
      )}
      {validation.formError && (
        <div className="space-y-2.5">
          <InlineAlert tone="error" message={validation.formError} />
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

      <form onSubmit={handleSubmit} noValidate aria-busy={isSubmitting} className="space-y-4">
        <FormField id="email" label="Email Address" required error={validation.getError('email')}>
          {(controlProps) => (
            <input
              {...controlProps}
              name="email"
              type="email"
              autoComplete="username"
              spellCheck={false}
              autoCapitalize="none"
              required
              value={email}
              onChange={(e) => {
                const next = e.target.value;
                setEmail(next);
                validation.onFieldChange('email', { email: next, credential });
              }}
              onBlur={() => validation.onFieldBlur('email', { email, credential })}
              placeholder="owner@yourshop.com"
              disabled={isSubmitting}
              className={fieldInputClass(Boolean(validation.getError('email')))}
            />
          )}
        </FormField>

        <CredentialPinInput
          id="pin-credential"
          name={labels.name}
          label={labels.field}
          value={credential}
          onChange={(next) => {
            setCredential(next);
            validation.onFieldChange('credential', { email, credential: next });
          }}
          onBlur={() => validation.onFieldBlur('credential', { email, credential })}
          error={validation.getError('credential')}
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
