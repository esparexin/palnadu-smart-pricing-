'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import type { GuestProfileDto, GuestQuotationDetail } from '@palnadu/contracts';
import { EmptyState } from '@palnadu/ui/empty-state';
import { useNotification } from '@palnadu/ui/notification-context';
import { shareOrDownloadPdf, type PdfShareOutcome } from '@palnadu/ui/pdf-share';
import { TableSkeleton } from '@palnadu/ui/skeleton';
import { GuestProfileCard } from '../components/storefront/guest-profile-card';
import { GuestQuotationModal } from '../components/storefront/guest-quotation-modal';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { useStorefront } from '../provider';
import { useShop } from '../context/shop-context';

function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function GuestQuotationsPage() {
  const storefront = useStorefront();
  const { href } = useShop();
  const { notify } = useNotification();
  const [profile, setProfile] = useState<GuestProfileDto | null>(null);
  const [quotations, setQuotations] = useState<GuestQuotationDetail[]>([]);
  const [selected, setSelected] = useState<GuestQuotationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [sharingId, setSharingId] = useState<string | null>(null);

  const loadQuotations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await storefront.listGuestQuotations();
      setProfile(res.profile);
      setQuotations(res.quotations);
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load quotations.',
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
        notify({
          type: 'error',
          message: errorMessage || 'Could not prepare PDF for sharing.',
        });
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

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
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
          ) : quotations.length === 0 ? (
            <EmptyState
              variant="blue"
              title="No quotations yet"
              description="Submit a quote request from your quote cart to track it here."
              action={{ label: 'Open Quote Cart', href: href('/basket') }}
            />
          ) : (
            <>
              <div className="space-y-2.5 md:hidden">
                {quotations.map((q) => (
                  <div
                    key={q.id}
                    className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono text-sm font-bold text-blue-600">
                          {q.referenceNumber}
                        </div>
                        <div className="text-xs text-slate-500">
                          {new Date(q.createdAt).toLocaleDateString()} · {q.requestedItems.length}{' '}
                          {q.requestedItems.length === 1 ? 'item' : 'items'}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-slate-700">
                        {formatStatus(q.status)}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelected(q)}
                        className="min-h-[44px] flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        {q.issuedDocument ? 'View / Print' : 'Details'}
                      </button>
                      {q.issuedDocument && (
                        <>
                          <a
                            href={storefront.getGuestQuotationPdfUrl(q.id)}
                            download={`Quotation-${q.referenceNumber}.pdf`}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            PDF
                          </a>
                          <button
                            type="button"
                            disabled={sharingId === q.id}
                            onClick={() => handleShareRowPdf(q)}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                          >
                            {sharingId === q.id ? 'Sharing...' : 'Share'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
                <table className="w-full text-left text-sm text-slate-700">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800">
                    <tr>
                      <th scope="col" className="px-4 py-2.5">
                        Reference
                      </th>
                      <th scope="col" className="px-4 py-2.5">
                        Date
                      </th>
                      <th scope="col" className="px-4 py-2.5">
                        Items
                      </th>
                      <th scope="col" className="px-4 py-2.5">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-2.5">
                        Email
                      </th>
                      <th scope="col" className="px-4 py-2.5 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {quotations.map((q) => (
                      <tr key={q.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-mono font-bold text-blue-600">
                          {q.referenceNumber}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-500">
                          {new Date(q.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-2.5">{q.requestedItems.length}</td>
                        <td className="px-4 py-2.5 text-xs font-semibold text-slate-700">
                          {formatStatus(q.status)}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600">
                          {q.customerEmail || '—'}
                        </td>
                        <td className="space-x-2 px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelected(q)}
                            className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                          >
                            {q.issuedDocument ? 'View / Print' : 'Details'}
                          </button>
                          {q.issuedDocument && (
                            <>
                              <a
                                href={storefront.getGuestQuotationPdfUrl(q.id)}
                                download={`Quotation-${q.referenceNumber}.pdf`}
                                className="inline-flex min-h-[44px] items-center rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                PDF
                              </a>
                              <button
                                type="button"
                                disabled={sharingId === q.id}
                                onClick={() => handleShareRowPdf(q)}
                                className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                              >
                                {sharingId === q.id ? 'Sharing...' : 'Share'}
                              </button>
                            </>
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
