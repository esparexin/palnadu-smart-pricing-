'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { buildShopStorefrontPath, type ShopWithMembership } from '@palnadu/contracts';
import { ApiClientError, apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../context/auth-context';
import { buildStorefrontHref, copyPublicQuoteLink } from '../lib/quote-links';

function OnboardingStepCard({
  title,
  description,
  actions,
}: {
  title: string;
  description: React.ReactNode;
  actions: React.ReactNode;
}) {
  return (
    <li className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold text-base text-slate-900">{title}</h2>
          <p className="mt-1 text-xs text-slate-600">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">{actions}</div>
      </div>
    </li>
  );
}

function EmailVerificationStep({ email, verified }: { email: string; verified: boolean }) {
  const { notify } = useNotification();
  const [resending, setResending] = useState(false);

  const handleResend = async () => {
    setResending(true);
    try {
      const res = await apiClient.resendVerification();
      notify({ type: 'info', message: res.message });
    } catch (err) {
      const msg = err instanceof ApiClientError ? err.message : 'Unable to resend verification.';
      notify({ type: 'error', message: msg });
    } finally {
      setResending(false);
    }
  };

  return (
    <OnboardingStepCard
      title="1. Verify Your Business Email"
      description={verified ? `Verified (${email})` : `Pending verification for ${email}.`}
      actions={
        verified ? (
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            Completed
          </span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="touch-target rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            {resending ? 'Sending...' : 'Resend Verification'}
          </button>
        )
      }
    />
  );
}

function hasShopProfileDetails(shop: ShopWithMembership | null): boolean {
  if (!shop) return false;
  return Boolean(shop.registeredAddress || shop.quotationTerms || shop.logoUrl);
}

export default function OwnerOnboardingPage() {
  const { user, activeShop } = useAuth();
  const { notify } = useNotification();
  const storefrontPath = activeShop ? buildShopStorefrontPath(activeShop.slug) : '/storefronts';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="font-bold text-2xl text-slate-900 tracking-tight">
          Shop Onboarding Checklist
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete these steps to configure{' '}
          <strong className="text-slate-900">{activeShop?.name ?? 'your shop'}</strong> and publish
          your personalized customer storefront.
        </p>
      </header>

      <ol className="space-y-4">
        <EmailVerificationStep
          email={user?.email ?? 'your email'}
          verified={Boolean(user?.emailVerifiedAt)}
        />

        <OnboardingStepCard
          title="2. Configure Business Profile, Logo & Quotation Defaults"
          description="Add your trading name, logo URL, registered address, GSTIN, bank details, and auto-issue preferences."
          actions={
            <Link
              href="/admin/settings"
              className="touch-target rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              {hasShopProfileDetails(activeShop) ? 'Review Settings' : 'Configure Profile'}
            </Link>
          }
        />

        <OnboardingStepCard
          title="3. Add Products & Private Pricing"
          description="Create categories, brands, products, variants, and images, or bulk upload via CSV."
          actions={
            <>
              <Link
                href="/admin/products/new"
                className="touch-target rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Add Product
              </Link>
              <Link
                href="/admin/imports"
                className="touch-target rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Import CSV
              </Link>
            </>
          }
        />

        <OnboardingStepCard
          title="4. Preview & Share Your Storefront"
          description={<span className="font-mono">{storefrontPath}</span>}
          actions={
            <>
              <button
                type="button"
                onClick={() => void copyPublicQuoteLink(storefrontPath, notify, 'Storefront link')}
                className="touch-target rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Copy Link
              </button>
              <a
                href={buildStorefrontHref(storefrontPath)}
                className="touch-target rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                Open Storefront
              </a>
            </>
          }
        />
      </ol>
    </div>
  );
}
