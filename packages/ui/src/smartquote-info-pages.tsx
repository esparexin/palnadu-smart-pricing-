import React from 'react';
import { WORKFLOW_STEPS } from './smartquote-content';
import { SmartQuoteIcon } from './smartquote-icons';
import {
  PageContainer,
  SmartQuotePrivacyPage,
  SmartQuoteTermsPage,
} from './smartquote-legal-pages';
import { SmartQuoteContactPage, SmartQuoteSupportPage } from './smartquote-support-pages';

export { SmartQuoteContactPage, SmartQuotePrivacyPage, SmartQuoteSupportPage, SmartQuoteTermsPage };

export function SmartQuoteAboutPage() {
  return (
    <PageContainer
      title="About Us"
      subtitle="Simple digital catalogues and private quotations for growing businesses."
    >
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <section className="sq-card sq-reveal space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5">
          <div className="flex items-center gap-2">
            <SmartQuoteIcon name="shield" />
            <h2 className="text-xs font-bold text-slate-900 sm:text-base">Why SmartQuote</h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
            Share products online while keeping rates private until you send an official quote.
          </p>
        </section>
        <section className="sq-card sq-reveal space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-5">
          <div className="flex items-center gap-2">
            <SmartQuoteIcon name="storefront" />
            <h2 className="text-xs font-bold text-slate-900 sm:text-base">Separate Shops</h2>
          </div>
          <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
            Each shop keeps its own catalogue, branding, pricing, and quotation PDFs isolated.
          </p>
        </section>
      </div>

      <section
        id="how-it-works"
        className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">How It Works</h2>
        <ol className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {WORKFLOW_STEPS.map((item) => (
            <li
              key={item.step}
              className="sq-reveal rounded-lg border border-slate-200 bg-slate-50 p-3 sm:p-3.5"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="text-xs font-semibold text-slate-900 sm:text-sm">{item.title}</h3>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-bold text-emerald-950">Explore SmartQuote</h2>
          <p className="text-xs text-emerald-900">
            Browse active shops or register your business in minutes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/storefronts"
            className="touch-target rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Browse Storefronts
          </a>
          <a
            href="/contact"
            className="touch-target rounded-lg border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-50"
          >
            Contact Us
          </a>
        </div>
      </section>
    </PageContainer>
  );
}
