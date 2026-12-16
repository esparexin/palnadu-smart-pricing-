'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { PIN_POLICY, validateNewPin } from '@palnadu/contracts';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { ResetPinOtpConfirmStep } from './reset-pin-otp-confirm-step';

export function ResetPinOtpFlow() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(() => searchParams.get('email')?.trim() ?? '');
  const [step, setStep] = useState<'request_otp' | 'verify_otp' | 'done'>('request_otp');
  const [otp, setOtp] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) return setError('Please enter your registered email address.');
    setSubmitting(true);
    try {
      const res = await apiClient.requestPinResetOtp({ email: trimmed });
      setEmail(trimmed);
      setInfoMessage(res.message);
      setStep('verify_otp');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to send verification OTP.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    if (!/^\d{6}$/.test(otp))
      return setError(`Enter the ${PIN_POLICY.OTP_LENGTH}-digit OTP sent to your email.`);
    const pinIssue = validateNewPin(newPin);
    if (pinIssue) return setError(pinIssue);
    if (newPin !== confirmPin) return setError('New PIN and confirmation do not match.');

    setSubmitting(true);
    try {
      const res = await apiClient.resetPinWithOtp({
        email: email.trim().toLowerCase(),
        otp,
        newPin,
      });
      setInfoMessage(res.message);
      setStep('done');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to verify OTP and reset PIN.');
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'done') {
    return (
      <div
        role="status"
        className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 space-y-3"
      >
        <p className="font-medium">{infoMessage}</p>
        <a
          href="/login"
          className="touch-target inline-flex items-center font-semibold text-emerald-800 hover:underline"
        >
          Return to Sign In &rarr;
        </a>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800"
        >
          {error}
        </div>
      )}
      {infoMessage && step === 'verify_otp' && (
        <div
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900"
        >
          {infoMessage}
        </div>
      )}
      {step === 'request_otp' ? (
        <form onSubmit={handleRequestOtp} noValidate className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              placeholder="owner@yourshop.com"
              className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm shadow-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="touch-target w-full justify-center rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-sm text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            {submitting ? 'Sending OTP...' : 'Send Verification OTP'}
          </button>
        </form>
      ) : (
        <ResetPinOtpConfirmStep
          otp={otp}
          onOtpChange={setOtp}
          newPin={newPin}
          onNewPinChange={setNewPin}
          confirmPin={confirmPin}
          onConfirmPinChange={setConfirmPin}
          submitting={submitting}
          onSubmit={handleConfirmReset}
          onChangeEmail={() => {
            setStep('request_otp');
            setError(null);
          }}
        />
      )}
    </div>
  );
}
