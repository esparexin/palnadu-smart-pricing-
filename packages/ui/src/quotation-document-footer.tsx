import React from 'react';
import { SMARTQUOTE_BRAND, type CompanyProfile } from '@palnadu/contracts';

export function QuotationFooter({ profile }: { profile: CompanyProfile | null }) {
  return (
    <>
      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-6 border-t border-slate-200 pt-6 text-[11px] text-slate-600">
        <div>
          <div className="font-bold uppercase tracking-wider text-slate-900 mb-1">
            Terms &amp; Conditions:
          </div>
          <div className="whitespace-pre-line leading-relaxed">
            {profile?.quotationTerms || 'Standard commercial supply terms apply.'}
          </div>
        </div>
        {profile?.bankDetails?.trim() && (
          <div>
            <div className="font-bold uppercase tracking-wider text-slate-900 mb-1">
              Remittance Reference:
            </div>
            <div className="whitespace-pre-line leading-relaxed font-mono">
              {profile.bankDetails}
            </div>
          </div>
        )}
      </div>

      <div className="mt-12 flex justify-between items-end pt-8 border-t border-slate-100 text-xs">
        <div className="text-[11px] text-ink-muted">
          System Generated Quotation • {profile?.companyName || SMARTQUOTE_BRAND.fullTitle}
        </div>
        <div className="text-center">
          <div className="w-48 border-b border-slate-400 mb-1" />
          <div className="font-bold text-slate-800">Authorized Signatory</div>
          <div className="text-[10px] text-slate-500">Commercial Operations</div>
        </div>
      </div>
    </>
  );
}
