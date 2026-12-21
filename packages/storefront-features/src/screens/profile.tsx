'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { GuestProfileDto } from '@palnadu/contracts';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { GuestProfileCard } from '../components/storefront/guest-profile-card';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { useShop } from '../context/shop-context';
import { useStorefront } from '../provider';

export default function GuestProfilePage() {
  const storefront = useStorefront();
  const { href } = useShop();
  const [profile, setProfile] = useState<GuestProfileDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await storefront.listGuestQuotations();
      setProfile(res.profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load profile details.');
    } finally {
      setLoading(false);
    }
  }, [storefront]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  return (
    <div className="storefront flex min-h-screen flex-col bg-surface">
      <StorefrontHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-3 py-4 sm:px-6 sm:py-6 lg:px-8"
      >
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-lg font-bold tracking-tight text-ink sm:text-2xl">Profile</h1>
          <Link
            href={href('/quotations')}
            className="inline-flex min-h-[44px] items-center text-xs font-semibold text-accent hover:underline sm:text-sm"
          >
            My Quotations &rarr;
          </Link>
        </div>

        {loading ? (
          <LoadingState label="Loading profile..." />
        ) : error ? (
          <ErrorState
            title="Unable to load profile"
            message={error}
            retry={() => void loadProfile()}
            retryLabel="Retry"
          />
        ) : (
          <GuestProfileCard
            profile={profile}
            loaded
            defaultOpenWhenEmpty
            onProfileChange={setProfile}
          />
        )}
      </main>

      <StorefrontFooter />
    </div>
  );
}
