'use client';

import React, { useEffect, useState } from 'react';
import type { GuestQuotationDetail } from '@palnadu/contracts';
import { shareOrDownloadPdf, type PdfShareOutcome } from '@palnadu/ui/pdf-share';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { useNotification } from '@palnadu/ui/notification-context';
import { useStorefront } from '../../provider';
import { GuestQuotationEmailEditor } from './guest-quotation-detail-parts';
import {
  GuestQuotationBody,
  QuotationModalFooter,
  ShareHeaderButton,
} from './guest-quotation-modal-sections';
import { formatQuotationStatus } from './guest-quotation-parts';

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
  const [emailOpen, setEmailOpen] = useState(false);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    setEditEmail(quotation?.customerEmail || '');
    setEmailOpen(false);
  }, [quotation]);

  if (!quotation) return null;

  const pdfUrl = quotation.issuedDocument
    ? storefront.getGuestQuotationPdfUrl(quotation.id)
    : undefined;
  const hasAwaited = quotation.requestedItems.some((i) => i.pricingStatus === 'price_awaited');

  const handleCorrectEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmail(true);
    try {
      const updated = await storefront.updateGuestQuotationEmail(
        quotation.id,
        editEmail.trim() || null,
      );
      onUpdated(updated);
      setEmailOpen(false);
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

  const handleSharePdf = async () => {
    if (!pdfUrl) return;
    setSharing(true);
    try {
      const { outcome } = await shareOrDownloadPdf({
        url: pdfUrl,
        filename: `Quotation-${quotation.referenceNumber}.pdf`,
        title: `Quotation ${quotation.referenceNumber}`,
      });
      onShareResult?.(outcome);
    } catch (err) {
      onShareResult?.('error', err instanceof Error ? err.message : 'Could not share PDF.');
    } finally {
      setSharing(false);
    }
  };

  return (
    <WorkflowDialog
      fullScreen
      title={quotation.referenceNumber}
      headerAction={
        pdfUrl ? (
          <ShareHeaderButton sharing={sharing} onShare={() => void handleSharePdf()} />
        ) : undefined
      }
      hideHeaderClose
      onClose={onClose}
      footer={<QuotationModalFooter quotation={quotation} pdfUrl={pdfUrl} onClose={onClose} />}
    >
      <div className="mx-auto max-w-4xl space-y-3">
        <div className="space-y-1 border-b border-line pb-1 text-xs print:hidden">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 truncate">
              {!quotation.issuedDocument && (
                <>
                  <span className="font-semibold text-ink">
                    {formatQuotationStatus(quotation.status)}
                  </span>
                  {quotation.revisionNumber > 0 && (
                    <span className="font-mono text-ink-muted">
                      {' '}
                      · Rev #{quotation.revisionNumber}
                    </span>
                  )}
                  <span className="text-ink-muted"> · </span>
                </>
              )}
              <span className="text-ink-muted">
                {quotation.customerEmail || 'No contact email'}
              </span>
            </div>
            <button
              type="button"
              aria-expanded={emailOpen}
              onClick={() => setEmailOpen((prev) => !prev)}
              className="inline-flex min-h-[44px] shrink-0 items-center text-xs font-semibold text-accent hover:underline"
            >
              {emailOpen ? 'Cancel' : quotation.customerEmail ? 'Update email' : 'Add email'}
            </button>
          </div>
          {quotation.expectedResponseText && hasAwaited && (
            <p className="font-medium text-amber-800">
              Expected reply: {quotation.expectedResponseText}
            </p>
          )}
          {emailOpen && (
            <GuestQuotationEmailEditor
              value={editEmail}
              saving={savingEmail}
              onChange={setEditEmail}
              onSubmit={handleCorrectEmail}
            />
          )}
        </div>
        <GuestQuotationBody quotation={quotation} pdfUrl={pdfUrl} onShareResult={onShareResult} />
      </div>
    </WorkflowDialog>
  );
}
