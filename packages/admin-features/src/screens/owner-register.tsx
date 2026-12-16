'use client';

import React from 'react';
import { SmartQuoteBrandMark } from '@palnadu/ui/smartquote-brand-mark';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { OwnerRegisterForm } from '../components/admin/owner-register-form';

export default function OwnerRegisterPage() {
  return (
    <SmartQuotePageShell>
      <div className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-lg space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center text-center">
            <a href="/">
              <SmartQuoteBrandMark />
            </a>
            <h1 className="mt-5 font-bold text-2xl text-slate-900 tracking-tight">
              Create Your SmartQuote Shop
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Launch your branded storefront and start receiving structured customer enquiries.
            </p>
          </div>
          <OwnerRegisterForm />
          <p className="border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
            Already registered?{' '}
            <a href="/login" className="font-semibold text-emerald-700 hover:underline">
              Sign In
            </a>
          </p>
        </div>
      </div>
    </SmartQuotePageShell>
  );
}
