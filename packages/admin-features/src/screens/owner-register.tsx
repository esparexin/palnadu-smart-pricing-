'use client';

import React from 'react';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { OwnerRegisterForm } from '../components/admin/owner-register-form';

export default function OwnerRegisterPage() {
  return (
    <SmartQuotePageShell>
      <div className="flex items-center justify-center px-4 py-6 sm:px-6 sm:py-8">
        <div className="w-full max-w-lg space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Create Your SmartQuote Shop
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Set up your online catalogue and start receiving quote requests.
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
