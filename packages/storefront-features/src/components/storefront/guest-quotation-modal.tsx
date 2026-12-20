'use client';

import React, { useEffect, useState } from 'react';
import type { GuestQuotationDetail } from '@palnadu/contracts';
import type { PdfShareOutcome } from '@palnadu/ui/pdf-share';
import { QuotationDocument } from '@palnadu/ui/quotation-document';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { useNotification } from '@palnadu/ui/notification-context';
import { useStorefront } from '../../provider';
import { formatQuotationStatus, GuestRequestedItemsList } from './guest-quotation-parts';

export interface GuestQuotationModalProps {
  quotation: GuestQuotationDetail | null;
  onClose: () => void;
  onUpdated: (quotation: GuestQuotationDetail) => void;
  onShareResult?: (outcome: PdfShareOutcome | 'error', errorMessage?: string) => void;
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
                Status: {formatQuotationStatus(quotation.status)}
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
          <GuestRequestedItemsList items={quotation.requestedItems} />
        )}
      </div>
    </WorkflowDialog>
  );
}
