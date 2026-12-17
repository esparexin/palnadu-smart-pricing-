'use client';

import React, { useEffect, useState } from 'react';
import type { GuestQuotationDetail } from '@palnadu/contracts';
import type { PdfShareOutcome } from '@palnadu/ui/pdf-share';
import { QuotationDocument } from '@palnadu/ui/quotation-document';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { useNotification } from '@palnadu/ui/notification-context';
import { useStorefront } from '../../provider';

export interface GuestQuotationModalProps {
  quotation: GuestQuotationDetail | null;
  onClose: () => void;
  onUpdated: (quotation: GuestQuotationDetail) => void;
  onShareResult?: (outcome: PdfShareOutcome | 'error', errorMessage?: string) => void;
}

function formatStatus(status: string): string {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (char) => char.toUpperCase());
}

export function GuestQuotationModal({
  quotation,
  onClose,
  onUpdated,
  onShareResult,
}: GuestQuotationModalProps) {
  const storefront = useStorefront();
  const { notify } = useNotification();
  const [editEmail, setEditEmail] = useState(quotation?.customerEmail || '');
  const [savingEmail, setSavingEmail] = useState(false);

  useEffect(() => {
    setEditEmail(quotation?.customerEmail || '');
  }, [quotation]);

  if (!quotation) return null;

  const handleCorrectEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = editEmail.trim();
    setSavingEmail(true);
    try {
      const updated = await storefront.updateGuestQuotationEmail(quotation.id, clean || null);
      onUpdated(updated);
      notify({ type: 'success', message: 'Contact email updated.' });
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update email.',
      });
    } finally {
      setSavingEmail(false);
    }
  };

  return (
    <WorkflowDialog fullScreen title={`Quotation ${quotation.referenceNumber}`} onClose={onClose}>
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-800">
                Status: {formatStatus(quotation.status)}
              </span>
              {quotation.revisionNumber > 0 && (
                <span className="font-mono text-slate-600">· Rev #{quotation.revisionNumber}</span>
              )}
            </div>
            {quotation.expectedResponseText &&
              quotation.requestedItems.some((i) => i.pricingStatus === 'price_awaited') && (
                <p className="font-medium text-amber-800">
                  Expected reply: {quotation.expectedResponseText}
                </p>
              )}
          </div>

          <form
            onSubmit={handleCorrectEmail}
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label htmlFor="quote-email-fix" className="block text-xs font-medium text-slate-700">
                Contact email (optional)
              </label>
              <input
                id="quote-email-fix"
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="name@company.com"
                className="mt-1 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingEmail}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
            >
              {savingEmail ? 'Saving...' : 'Update Email'}
            </button>
          </form>
        </div>

        {quotation.issuedDocument ? (
          <QuotationDocument
            quotation={quotation.issuedDocument}
            companyProfile={null}
            pdfDownloadUrl={storefront.getGuestQuotationPdfUrl(quotation.id)}
            onShareResult={onShareResult}
          />
        ) : (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div>
              <h3 className="text-base font-bold text-slate-900">Requested Items</h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Pricing and PDF download will appear here once issued.
              </p>
            </div>
            <ul className="divide-y divide-slate-100">
              {quotation.requestedItems.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-900">
                      {item.productName}
                      {item.itemType === 'unlisted' && (
                        <span className="ml-1.5 text-xs font-medium text-amber-700">
                          (Unlisted)
                        </span>
                      )}
                    </div>
                    {(item.variantModel || item.sku || item.requestedSpecs) && (
                      <div className="text-xs text-slate-500">
                        {[item.variantModel, item.sku, item.requestedSpecs]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                  </div>
                  <div className="shrink-0 text-right text-xs font-semibold text-slate-700">
                    <div>
                      {item.quantity} {item.unit}
                    </div>
                    {item.pricingStatus !== 'quoted' && (
                      <div className="font-medium text-amber-700">
                        {item.pricingStatus === 'not_available' ? 'Not Available' : 'Price Awaited'}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </WorkflowDialog>
  );
}
