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
      notify({
        type: 'success',
        message: 'Quotation contact email updated.',
      });
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to update quotation contact email.',
      });
    } finally {
      setSavingEmail(false);
    }
  };

  return (
    <WorkflowDialog fullScreen title={`Quotation ${quotation.referenceNumber}`} onClose={onClose}>
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Quotation Status
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold uppercase text-blue-800">
                  {quotation.status}
                </span>
                {quotation.revisionNumber > 0 && (
                  <span className="font-mono text-xs font-semibold text-slate-700">
                    Rev #{quotation.revisionNumber}
                  </span>
                )}
              </div>
              {quotation.expectedResponseText &&
                quotation.requestedItems.some((i) => i.pricingStatus === 'price_awaited') && (
                  <p className="mt-1 text-xs font-medium text-amber-800">
                    Pending item response timeframe: {quotation.expectedResponseText}
                  </p>
                )}
            </div>
          </div>

          <form
            onSubmit={handleCorrectEmail}
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label
                htmlFor="quote-email-fix"
                className="block text-xs font-semibold text-slate-700"
              >
                Contact Email (Optional)
              </label>
              <input
                id="quote-email-fix"
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="name@company.com"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm min-h-[44px] focus:border-blue-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingEmail}
              className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
            >
              {savingEmail ? 'Saving...' : 'Save Contact Email'}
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
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Requested Items</h3>
              <p className="text-xs text-slate-500 mt-1">
                Your enquiry is currently <strong>{quotation.status}</strong>. Official pricing,
                printable quotation document, PDF download, and sharing become available once our
                team issues this quotation.
              </p>
            </div>
            <ul className="divide-y divide-slate-100">
              {quotation.requestedItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <div className="font-semibold text-slate-900">
                      {item.productName}
                      {item.itemType === 'unlisted' && (
                        <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          Unlisted
                        </span>
                      )}
                    </div>
                    {(item.variantModel || item.sku || item.requestedSpecs) && (
                      <div className="text-xs font-mono text-slate-500">
                        {item.variantModel || ''} {item.sku ? `(${item.sku})` : ''}
                        {item.requestedSpecs ? ` · ${item.requestedSpecs}` : ''}
                      </div>
                    )}
                  </div>
                  <div className="text-right font-mono text-xs font-bold text-slate-700">
                    <div>
                      {item.quantity} {item.unit}
                    </div>
                    {item.pricingStatus !== 'quoted' && (
                      <div className="text-[11px] font-medium text-amber-700">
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
