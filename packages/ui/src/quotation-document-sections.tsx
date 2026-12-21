import React from 'react';
import {
  formatCurrencyFromPaise,
  formatCustomerAddress,
  formatDateDisplay,
  SMARTQUOTE_BRAND,
  type AdminQuotationDetail,
  type CompanyProfile,
} from '@palnadu/contracts';
import { QuotationFooter, QuotationTotals } from './quotation-document-footer';

export { QuotationFooter, QuotationTotals };

export const formatInr = (paise: number): string =>
  formatCurrencyFromPaise(paise, { maximumFractionDigits: 2 });

function CompanyContactInfo({ profile }: { profile: CompanyProfile | null }) {
  if (!profile) return null;
  return (
    <div className="space-y-1 text-xs text-slate-600">
      {profile.tradingName && <p className="font-semibold text-slate-700">{profile.tradingName}</p>}
      {profile.registeredAddress && (
        <p className="max-w-sm whitespace-pre-line text-slate-500">{profile.registeredAddress}</p>
      )}
      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-0.5 text-slate-500">
        {profile.contactPhone && <span>Phone: {profile.contactPhone}</span>}
        {profile.contactEmail && <span>Email: {profile.contactEmail}</span>}
        {profile.websiteUrl && <span>Web: {profile.websiteUrl}</span>}
      </div>
      {profile.gstin && (
        <p className="font-mono font-bold text-slate-700">GSTIN: {profile.gstin}</p>
      )}
    </div>
  );
}

function SellerDetailsBlock({ profile }: { profile: CompanyProfile | null }) {
  if (!profile) return null;
  return (
    <>
      <div className="hidden sm:block print:block">
        <CompanyContactInfo profile={profile} />
      </div>
      <details className="sm:hidden print:hidden">
        <summary className="inline-flex min-h-[44px] cursor-pointer items-center text-xs font-semibold text-accent">
          Seller details
        </summary>
        <div className="pt-1">
          <CompanyContactInfo profile={profile} />
        </div>
      </details>
    </>
  );
}

export function QuotationDocumentHeader({
  profile,
  quotation,
}: {
  profile: CompanyProfile | null;
  quotation: AdminQuotationDetail;
}) {
  const formattedDate = formatDateDisplay(quotation.updatedAt || quotation.createdAt);
  const hasAwaited = quotation.items.some((i) => i.pricingStatus === 'price_awaited');

  return (
    <div className="flex flex-col justify-between gap-3 border-b-2 border-slate-900 pb-4 sm:flex-row sm:items-start sm:gap-6 sm:pb-6">
      <div className="space-y-1.5">
        <h1 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
          {profile?.companyName || SMARTQUOTE_BRAND.fullTitle}
        </h1>
        <SellerDetailsBlock profile={profile} />
      </div>

      <div className="space-y-1 sm:text-right">
        <div className="hidden rounded bg-slate-900 px-3 py-1 text-xs font-black uppercase tracking-wider text-white sm:inline-block print:inline-block">
          Commercial Estimate
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 sm:block">
          <div className="font-mono text-base font-black text-blue-600 sm:mt-2 sm:text-lg">
            {quotation.referenceNumber}
          </div>
          <p className="text-xs text-slate-600">
            <span className="font-medium text-slate-800">{formattedDate}</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span className="font-bold uppercase text-slate-900">{quotation.status}</span>
            {quotation.revisionNumber > 0 && (
              <span className="ml-1.5 font-mono text-slate-700">
                Rev #{quotation.revisionNumber}
              </span>
            )}
          </p>
        </div>
        {quotation.expectedResponseText && hasAwaited && (
          <p className="text-xs font-medium text-amber-700">
            Pending Quote ETA: {quotation.expectedResponseText}
          </p>
        )}
      </div>
    </div>
  );
}

export function QuotationBillTo({ quotation }: { quotation: AdminQuotationDetail }) {
  const formattedAddress = formatCustomerAddress(quotation.customerAddress);
  const hasSecondary = Boolean(
    quotation.customerPhone ||
    quotation.customerEmail ||
    quotation.customerNotes ||
    formattedAddress,
  );

  return (
    <div className="my-4 border-b border-line pb-3 sm:my-6 sm:grid sm:grid-cols-2 sm:gap-4 sm:rounded-lg sm:border-0 sm:bg-slate-50 sm:p-4 print:grid print:grid-cols-2 print:gap-4 print:rounded-lg print:bg-slate-50 print:p-4">
      <div>
        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
          Prepared For:{' '}
        </span>
        <span className="text-sm font-bold text-slate-900">{quotation.customerName}</span>
        {formattedAddress && (
          <div className="mt-1.5 hidden sm:block print:block">
            <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
              Quotation / Site Address:
            </div>
            <div className="mt-0.5 whitespace-pre-line text-xs text-slate-700">
              {formattedAddress}
            </div>
          </div>
        )}
        <div className="mt-1 hidden sm:block print:block">
          {quotation.customerPhone && (
            <div className="text-xs text-slate-600">Phone: {quotation.customerPhone}</div>
          )}
          {quotation.customerEmail && (
            <div className="text-xs text-slate-600">Email: {quotation.customerEmail}</div>
          )}
        </div>
      </div>

      {quotation.customerNotes && (
        <div className="hidden sm:block print:block">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Project / Site Notes:
          </div>
          <div className="mt-1 whitespace-pre-line text-xs italic text-slate-600">
            {quotation.customerNotes}
          </div>
        </div>
      )}

      {hasSecondary && (
        <details className="mt-1 sm:hidden print:hidden">
          <summary className="inline-flex min-h-[44px] cursor-pointer items-center text-xs font-semibold text-accent">
            Customer address, contact &amp; notes
          </summary>
          <div className="space-y-1 pt-1 text-xs text-slate-600">
            {formattedAddress && (
              <div>
                <div className="font-semibold text-slate-700">Quotation / Site Address</div>
                <div className="whitespace-pre-line text-slate-700">{formattedAddress}</div>
              </div>
            )}
            {quotation.customerPhone && <div>Phone: {quotation.customerPhone}</div>}
            {quotation.customerEmail && <div>Email: {quotation.customerEmail}</div>}
            {quotation.customerNotes && (
              <div className="mt-1 whitespace-pre-line italic">
                Notes: {quotation.customerNotes}
              </div>
            )}
          </div>
        </details>
      )}
    </div>
  );
}
