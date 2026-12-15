'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { GuestProfileDto, GuestQuotationDetail } from '@palnadu/contracts';
import { NotificationBanner } from '@palnadu/ui/notification-banner';
import { useNotification } from '@palnadu/ui/notification-context';
import { GuestProfileCard } from '../components/storefront/guest-profile-card';
import { GuestQuotationModal } from '../components/storefront/guest-quotation-modal';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { useStorefront } from '../provider';

export default function GuestQuotationsPage() {
  const storefront = useStorefront();
  const { notify } = useNotification();
  const [profile, setProfile] = useState<GuestProfileDto | null>(null);
  const [quotations, setQuotations] = useState<GuestQuotationDetail[]>([]);
  const [selected, setSelected] = useState<GuestQuotationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recovering, setRecovering] = useState(false);

  const loadQuotations = useCallback(
    async (focusQuotationId?: string | null) => {
      setLoading(true);
      try {
        const res = await storefront.listGuestQuotations();
        setProfile(res.profile);
        setQuotations(res.quotations);
        if (focusQuotationId) {
          const match = res.quotations.find((q) => q.id === focusQuotationId);
          if (match) setSelected(match);
        }
      } catch (err) {
        notify({
          type: 'error',
          message: err instanceof Error ? err.message : 'Failed to load guest quotations.',
        });
      } finally {
        setLoading(false);
      }
    },
    [storefront, notify],
  );

  useEffect(() => {
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const token = params?.get('token');
    if (token) {
      window.history.replaceState({}, '', '/quotations');
      storefront
        .consumeGuestEmailToken(token)
        .then((consumed) => {
          notify({
            type: 'success',
            message:
              consumed.purpose === 'verify_email'
                ? `Verified ${consumed.email} for your quotations.`
                : `Restored verified quotation access for ${consumed.email}.`,
          });
          return loadQuotations(consumed.quotationId);
        })
        .catch((err) => {
          notify({
            type: 'error',
            message:
              err instanceof Error ? err.message : 'Verification or recovery link is invalid.',
          });
          return loadQuotations();
        });
      return;
    }
    void loadQuotations();
  }, [storefront, notify, loadQuotations]);

  const handleRecoveryRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = recoveryEmail.trim();
    if (!email) return;
    setRecovering(true);
    try {
      const res = await storefront.requestGuestAccessRecovery(email);
      notify({ type: 'info', message: res.message });
      setRecoveryEmail('');
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Could not send access link.',
      });
    } finally {
      setRecovering(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <StorefrontHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 pb-24 sm:px-6 md:pb-8 lg:px-8">
        <NotificationBanner />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              My Quotations &amp; Guest Profile
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              Track your quotation requests and download official PDFs directly from this browser.
            </p>
          </div>
          <Link
            href="/"
            className="hidden md:inline-flex min-h-[44px] items-center justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            Browse Catalogue
          </Link>
        </div>

        <GuestProfileCard profile={profile} onProfileChange={setProfile} />

        <section className="space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            Quotation History ({quotations.length})
          </h2>

          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              Loading your quotations...
            </div>
          ) : quotations.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No quotation requests found in this browser session yet. Submit an enquiry from your{' '}
              <Link href="/basket" className="font-semibold text-blue-600 hover:underline">
                Quote Basket
              </Link>{' '}
              or recover access below using a verified email.
            </div>
          ) : (
            <>
              <div className="space-y-3 md:hidden">
                {quotations.map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-sm font-bold text-blue-600">
                          {q.referenceNumber}
                        </div>
                        <div className="text-xs text-slate-500">
                          {new Date(q.createdAt).toLocaleDateString()} · {q.requestedItems.length}{' '}
                          item(s)
                        </div>
                      </div>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-800">
                        {q.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setSelected(q)}
                        className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        {q.issuedDocument ? 'View / Print Quote' : 'View Details'}
                      </button>
                      {q.issuedDocument && (
                        <a
                          href={storefront.getGuestQuotationPdfUrl(q.id)}
                          download={`Quotation-${q.referenceNumber}.pdf`}
                          className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          PDF
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                <table className="w-full text-left text-sm text-slate-700">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-900">
                    <tr>
                      <th className="px-4 py-3">Reference</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Items</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {quotations.map((q) => (
                      <tr key={q.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono font-bold text-blue-600">
                          {q.referenceNumber}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {new Date(q.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3">{q.requestedItems.length}</td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold uppercase text-slate-800">
                            {q.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {q.customerEmail || '—'}
                        </td>
                        <td className="px-4 py-3 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setSelected(q)}
                            className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                          >
                            {q.issuedDocument ? 'View / Print' : 'Details'}
                          </button>
                          {q.issuedDocument && (
                            <a
                              href={storefront.getGuestQuotationPdfUrl(q.id)}
                              download={`Quotation-${q.referenceNumber}.pdf`}
                              className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                              Download PDF
                            </a>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-slate-900">
            Access Quotations From Another Browser or Device
          </h2>
          <p className="text-xs text-slate-500">
            Enter a previously verified email address to receive an expiring access link. Unverified
            emails cannot be used to recover quotations.
          </p>
          <form onSubmit={handleRecoveryRequest} className="flex flex-col gap-2 sm:flex-row">
            <input
              type="email"
              required
              value={recoveryEmail}
              onChange={(e) => setRecoveryEmail(e.target.value)}
              placeholder="verified-email@company.com"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm min-h-[44px] focus:border-blue-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={recovering}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {recovering ? 'Sending...' : 'Email Recovery Link'}
            </button>
          </form>
        </section>
      </main>

      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 p-3.5 shadow-lg backdrop-blur pb-safe">
        <Link
          href="/"
          className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          Browse Catalogue
        </Link>
      </div>

      <GuestQuotationModal
        quotation={selected}
        onClose={() => setSelected(null)}
        onUpdated={(updated) => {
          setSelected(updated);
          setQuotations((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
        }}
      />

      <StorefrontFooter />
    </div>
  );
}
