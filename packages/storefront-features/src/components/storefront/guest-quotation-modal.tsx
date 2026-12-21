'use client';

import React, { useEffect, useState } from 'react';
import { formatCustomerAddress, type GuestQuotationDetail } from '@palnadu/contracts';
import { shareOrDownloadPdf, type PdfShareOutcome } from '@palnadu/ui/pdf-share';
import { QuotationDocument, QuotationDocumentActions } from '@palnadu/ui/quotation-document';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { useNotification } from '@palnadu/ui/notification-context';
import { useStorefront } from '../../provider';
import {
  formatQuotationStatus,
  GuestQuotationEmailEditor,
  GuestRequestedItemsList,
} from './guest-quotation-parts';

export interface GuestQuotationModalProps {
  quotation: GuestQuotationDetail | null;
  onClose: () => void;
  onUpdated: (quotation: GuestQuotationDetail) => void;
  onShareResult?: (outcome: PdfShareOutcome | 'error', errorMessage?: string) => void;
}

function ShareHeaderButton({ sharing, onShare }: { sharing: boolean; onShare: () => void }) {
  return (
    <button
      type="button"
      disabled={sharing}
      onClick={onShare}
      className="touch-target inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-line-strong bg-surface-card px-3 text-xs font-semibold text-ink hover:bg-surface disabled:opacity-50"
    >
      <svg
        className="h-4 w-4"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
        />
      </svg>
      <span>{sharing ? 'Sharing...' : 'Share'}</span>
    </button>
  );
}

function QuotationModalFooter({
  quotation,
  pdfUrl,
  onClose,
}: {
  quotation: GuestQuotationDetail;
  pdfUrl?: string;
  onClose: () => void;
}) {
  return (
    <div className="mx-auto max-w-4xl">
      {quotation.issuedDocument ? (
        <QuotationDocumentActions
          referenceNumber={quotation.referenceNumber}
          pdfDownloadUrl={pdfUrl}
          onClose={onClose}
        />
      ) : (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="touch-target inline-flex h-11 min-h-[44px] w-full items-center justify-center rounded-lg border border-line-strong bg-surface-card px-4 text-sm font-semibold text-ink hover:bg-surface sm:w-auto"
          >
            Close
          </button>
        </div>
      )}
    </div>
  );
}

function GuestQuotationBody({
  quotation,
  pdfUrl,
  onShareResult,
}: {
  quotation: GuestQuotationDetail;
  pdfUrl?: string;
  onShareResult?: GuestQuotationModalProps['onShareResult'];
}) {
  if (quotation.issuedDocument) {
    return (
      <QuotationDocument
        quotation={quotation.issuedDocument}
        companyProfile={null}
        pdfDownloadUrl={pdfUrl}
        hideToolbar
        onShareResult={onShareResult}
      />
    );
  }
  const siteAddress = formatCustomerAddress(quotation.customerAddress);
  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-line bg-surface-card p-3 text-xs">
        <div className="font-semibold text-ink">Customer: {quotation.customerName}</div>
        {siteAddress && (
          <div className="mt-1 whitespace-pre-line text-ink-muted">
            <span className="font-medium text-ink">Site / Quotation Address:</span>
            {'\n'}
            {siteAddress}
          </div>
        )}
      </div>
      <GuestRequestedItemsList items={quotation.requestedItems} />
    </div>
  );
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
