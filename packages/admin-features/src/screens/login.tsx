'use client';

import React from 'react';
import type { AuthPortal } from '@palnadu/contracts';
import { SmartQuoteBrandMark } from '@palnadu/ui/smartquote-brand-mark';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { PortalLoginForm } from '../components/admin/portal-login-form';

export interface PortalLoginScreenProps {
  portal?: AuthPortal;
}

export function PortalLoginScreen({ portal }: PortalLoginScreenProps) {
  return (
    <SmartQuotePageShell>
      <div className="flex items-center justify-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col items-center text-center">
            <SmartQuoteBrandMark />
            <h1 className="mt-5 font-bold text-2xl text-slate-900 tracking-tight">Sign In</h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Sign in to manage your SmartQuote storefront, products, pricing, and quotations.
            </p>
          </div>
          <PortalLoginForm portal={portal} />
          <p className="border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
            New to SmartQuote?{' '}
            <a href="/register" className="font-semibold text-emerald-700 hover:underline">
              Register your shop
            </a>
          </p>
        </div>
      </div>
    </SmartQuotePageShell>
  );
}

export default function AdminLoginPage() {
  return <PortalLoginScreen />;
}
