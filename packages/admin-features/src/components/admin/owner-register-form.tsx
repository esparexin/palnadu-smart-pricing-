'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LEGAL_DOCUMENT_VERSIONS, slugify } from '@palnadu/contracts';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { validateOwnerRegistration } from './credential-form-config';
import { CredentialPinInput } from './credential-pin-input';
import { OwnerRegisterShopFields } from './owner-register-shop-fields';

export function OwnerRegisterForm() {
  const router = useRouter();
  const { notify } = useNotification();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopSlug, setShopSlug] = useState('');
  const [manualSlug, setManualSlug] = useState(false);
  const [contactPhone, setContactPhone] = useState('');
  const [registeredAddress, setRegisteredAddress] = useState('');
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const issue = validateOwnerRegistration({ name, email, pin, shopName, shopSlug, acceptTerms });
    if (issue) return setError(issue);

    setSubmitting(true);
    try {
      await apiClient.registerOwner({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        pin,
        shopName: shopName.trim(),
        shopSlug: shopSlug.trim().toLowerCase(),
        contactPhone: contactPhone.trim() || undefined,
        registeredAddress: registeredAddress.trim() || undefined,
        acceptTerms: true,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      });
      notify({
        type: 'success',
        message: 'Shop account created! Complete your onboarding checklist.',
      });
      router.push('/admin/onboarding');
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : 'Unable to register shop. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  };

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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          {
            id: 'owner-name',
            label: 'Owner Full Name',
            type: 'text',
            autoComplete: 'name',
            value: name,
            setter: setName,
          },
          {
            id: 'owner-email',
            label: 'Business Email',
            type: 'email',
            autoComplete: 'email',
            value: email,
            setter: setEmail,
          },
        ].map((f) => (
          <div key={f.id}>
            <label htmlFor={f.id} className="block text-sm font-medium text-slate-700">
              {f.label}
            </label>
            <input
              id={f.id}
              type={f.type}
              autoComplete={f.autoComplete}
              required
              value={f.value}
              onChange={(e) => f.setter(e.target.value)}
              disabled={submitting}
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
        ))}
      </div>
      <CredentialPinInput
        id="owner-pin"
        name="pin"
        label="6-Digit Security PIN"
        value={pin}
        onChange={setPin}
        autoComplete="new-password"
        disabled={submitting}
        helperText="Choose 6 digits (avoid repeated or sequential numbers like 111111 or 123456)."
      />
      <OwnerRegisterShopFields
        shopName={shopName}
        onShopNameChange={(value) => {
          setShopName(value);
          if (!manualSlug) setShopSlug(slugify(value));
        }}
        shopSlug={shopSlug}
        onShopSlugChange={(value) => {
          setManualSlug(true);
          setShopSlug(value);
        }}
        contactPhone={contactPhone}
        onContactPhoneChange={setContactPhone}
        registeredAddress={registeredAddress}
        onRegisteredAddressChange={setRegisteredAddress}
        submitting={submitting}
      />
      <label className="flex items-start gap-2.5 pt-1 text-xs text-slate-700">
        <input
          type="checkbox"
          checked={acceptTerms}
          onChange={(e) => setAcceptTerms(e.target.checked)}
          disabled={submitting}
          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-700"
        />
        <span>
          I agree to the{' '}
          <a href="/terms" className="font-semibold text-emerald-700 underline">
            Terms &amp; Conditions
          </a>{' '}
          and{' '}
          <a href="/privacy" className="font-semibold text-emerald-700 underline">
            Privacy Policy
          </a>
          .
        </span>
      </label>
      <button
        type="submit"
        disabled={submitting}
        className="touch-target w-full justify-center rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-800 disabled:opacity-60"
      >
        {submitting ? 'Creating Shop Account...' : 'Create Shop & Continue'}
      </button>
    </form>
  );
}
