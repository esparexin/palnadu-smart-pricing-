'use client';

import React from 'react';
import type { AuthPortal } from '@palnadu/contracts';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import { PortalLoginForm } from '../components/admin/portal-login-form';

export interface PortalLoginScreenProps {
  portal?: AuthPortal;
}

export function PortalLoginScreen({ portal }: PortalLoginScreenProps) {
  const isPlatformAdmin = portal === 'platform_admin';
  return (
    <SmartQuotePageShell>
      <div className="flex items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-md space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {isPlatformAdmin ? 'Platform Admin Sign In' : 'Sign In'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {isPlatformAdmin
                ? 'Sign in with your platform administrator email and password.'
                : 'Manage your shop, products, and quotations.'}
            </p>
          </div>
          <PortalLoginForm portal={portal} />
          {!isPlatformAdmin && (
            <p className="border-t border-slate-200 pt-4 text-center text-xs text-slate-600">
              New to SmartQuote?{' '}
              <a href="/register" className="font-semibold text-emerald-700 hover:underline">
                Register your shop
              </a>
            </p>
          )}
        </div>
      </div>
    </SmartQuotePageShell>
  );
}

export default function AdminLoginPage() {
  return <PortalLoginScreen portal="platform_admin" />;
}
