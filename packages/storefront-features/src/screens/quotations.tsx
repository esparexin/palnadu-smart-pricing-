'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { GuestProfileDto, GuestQuotationDetail } from '@palnadu/contracts';
import { EmptyState } from '@palnadu/ui/empty-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { useNotification } from '@palnadu/ui/notification-context';
import { shareOrDownloadPdf, type PdfShareOutcome } from '@palnadu/ui/pdf-share';
import { TableSkeleton } from '@palnadu/ui/skeleton';
import { GuestProfileCard } from '../components/storefront/guest-profile-card';
import { GuestQuotationModal } from '../components/storefront/guest-quotation-modal';
import { GuestQuotationsList } from '../components/storefront/guest-quotations-list';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { useShop } from '../context/shop-context';
import { useStorefront } from '../provider';

export default function GuestQuotationsPage() {
  const storefront = useStorefront();
  const { href } = useShop();
  const { notify } = useNotification();
  const [profile, setProfile] = useState<GuestProfileDto | null>(null);
  const [quotations, setQuotations] = useState<GuestQuotationDetail[]>([]);
  const [selected, setSelected] = useState<GuestQuotationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);

  const loadQuotations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await storefront.listGuestQuotations();
      setProfile(res.profile);
      setQuotations(res.quotations);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load quotations.';
      setError(message);
      notify({
        type: 'error',
        message,
      });
    } finally {
      setLoading(false);
    }
  }, [storefront, notify]);

  useEffect(() => {
    void loadQuotations();
  }, [loadQuotations]);

  const handleShareFeedback = useCallback(
    (outcome: PdfShareOutcome | 'error', errorMessage?: string) => {
      if (outcome === 'downloaded') {
        notify({
          type: 'info',
          message: 'PDF downloaded. Direct sharing is not supported in this browser.',
        });
      } else if (outcome === 'error') {
        notify({ type: 'error', message: errorMessage || 'Could not prepare PDF for sharing.' });
      }
    },
    [notify],
  );

  const handleShareRowPdf = async (quotation: GuestQuotationDetail) => {
    setSharingId(quotation.id);
    try {
      const { outcome } = await shareOrDownloadPdf({
        url: storefront.getGuestQuotationPdfUrl(quotation.id),
        filename: `Quotation-${quotation.referenceNumber}.pdf`,
        title: `Quotation ${quotation.referenceNumber}`,
      });
      handleShareFeedback(outcome);
    } catch (err) {
      handleShareFeedback('error', err instanceof Error ? err.message : undefined);
    } finally {
      setSharingId(null);
    }
  };

  return (
    <div className="storefront flex min-h-screen flex-col bg-slate-50">
      <StorefrontHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-3 py-4 sm:px-6 sm:py-6 lg:px-8"
      >
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            My Quotations
          </h1>
          <Link
            href={href('/')}
            className="hidden min-h-[44px] items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 md:inline-flex"
          >
            Browse Products
          </Link>
        </div>

        <GuestProfileCard profile={profile} onProfileChange={setProfile} />

        <section className="space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-700">History ({quotations.length})</h2>

          {loading ? (
            <TableSkeleton label="Loading quotations..." rows={3} />
          ) : error ? (
            <ErrorState
              title="Unable to load quotations"
              message={error}
              retry={() => void loadQuotations()}
              retryLabel="Retry"
            />
          ) : quotations.length === 0 ? (
            <EmptyState
              variant="blue"
              title="No quotations yet"
              description="Submit a quote request from your quote cart to track it here."
              action={{ label: 'Open Quote Cart', href: href('/basket') }}
            />
          ) : (
            <GuestQuotationsList
              quotations={quotations}
              sharingId={sharingId}
              getPdfUrl={(id) => storefront.getGuestQuotationPdfUrl(id)}
              onSelect={setSelected}
              onShare={(q) => void handleShareRowPdf(q)}
            />
          )}
        </section>
      </main>

      <GuestQuotationModal
        quotation={selected}
        onClose={() => setSelected(null)}
        onUpdated={(updated) => {
          setSelected(updated);
          setQuotations((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
        }}
        onShareResult={handleShareFeedback}
      />

      <StorefrontFooter />
    </div>
  );
}
