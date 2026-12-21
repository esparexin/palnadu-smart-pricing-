import React from 'react';
import {
  formatCurrencyFromPaise,
  SMARTQUOTE_BRAND,
  type AdminQuotationDetail,
  type CompanyProfile,
} from '@palnadu/contracts';

function formatInrLocal(paise: number): string {
  return formatCurrencyFromPaise(paise, { maximumFractionDigits: 2 });
}

export function QuotationTotals({ quotation }: { quotation: AdminQuotationDetail }) {
  return (
    <div className="my-4 flex justify-end sm:my-6">
      <div className="w-full space-y-1.5 border-t-2 border-slate-300 pt-3 text-xs sm:w-80 sm:space-y-2">
        <div className="flex justify-between text-slate-600">
          <span>Gross Subtotal:</span>
          <span className="font-mono font-semibold">{formatInrLocal(quotation.subtotalPaise)}</span>
        </div>
        {quotation.discountTotalPaise > 0 && (
          <div className="flex justify-between text-emerald-700">
            <span>Total Product Savings:</span>
            <span className="font-mono font-bold">
              -{formatInrLocal(quotation.discountTotalPaise)}
            </span>
          </div>
        )}
        <div className="flex justify-between border-t-2 border-slate-900 pt-2 text-sm font-black text-slate-900">
          <span>Estimated Total:</span>
          <span className="font-mono text-base text-blue-600">
            {formatInrLocal(quotation.grandTotalPaise)}
          </span>
        </div>
      </div>
    </div>
  );
}

function QuotationTermsBody({ profile }: { profile: CompanyProfile | null }) {
  return (
    <div className="grid grid-cols-1 gap-4 text-[11px] text-slate-600 sm:grid-cols-2 sm:gap-6">
      <div>
        <div className="mb-1 font-bold uppercase tracking-wider text-slate-900">
          Terms &amp; Conditions:
        </div>
        <div className="whitespace-pre-line leading-relaxed">
          {profile?.quotationTerms || 'Standard commercial supply terms apply.'}
        </div>
      </div>
      {profile?.bankDetails?.trim() && (
        <div>
          <div className="mb-1 font-bold uppercase tracking-wider text-slate-900">
            Remittance Reference:
          </div>
          <div className="whitespace-pre-line font-mono leading-relaxed">{profile.bankDetails}</div>
        </div>
      )}
    </div>
  );
}

export function QuotationFooter({ profile }: { profile: CompanyProfile | null }) {
  return (
    <>
      <details className="mt-4 border-t border-line py-1.5 sm:hidden print:hidden">
        <summary className="inline-flex min-h-[44px] cursor-pointer items-center text-xs font-semibold text-accent">
          Terms &amp; conditions
        </summary>
        <div className="pb-2 pt-1">
          <QuotationTermsBody profile={profile} />
        </div>
      </details>

      <div className="mt-8 hidden border-t border-slate-200 pt-6 sm:block print:block">
        <QuotationTermsBody profile={profile} />
      </div>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-slate-100 pt-4 text-xs sm:mt-12 sm:pt-8">
        <div className="text-[11px] text-ink-muted">
          System Generated Quotation • {profile?.companyName || SMARTQUOTE_BRAND.fullTitle}
        </div>
        <div className="text-center">
          <div className="mb-1 w-40 border-b border-slate-400 sm:w-48" />
          <div className="font-bold text-slate-800">Authorized Signatory</div>
          <div className="text-[10px] text-slate-500">Commercial Operations</div>
        </div>
      </div>
    </>
  );
}
