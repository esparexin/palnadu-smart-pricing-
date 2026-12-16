import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { FAQ_ITEMS, GETTING_STARTED_STEPS } from './smartquote-content';
import {
  PageContainer,
  SmartQuotePrivacyPage,
  SmartQuoteTermsPage,
} from './smartquote-legal-pages';

export { SmartQuotePrivacyPage, SmartQuoteTermsPage };

export function SmartQuoteAboutPage() {
  return (
    <PageContainer
      eyebrow={SMARTQUOTE_BRAND.fullTitle}
      title="About SmartQuote & Palnadu.dev"
      subtitle="Engineering practical, transparent digital quotation infrastructure for commercial sellers and distributors."
    >
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h2 className="font-bold text-lg text-slate-900">Our Mission</h2>
        <p>
          Many distributors, integrators, and wholesale dealers rely on manual spreadsheets and
          repetitive chat replies to send quotations. {SMARTQUOTE_BRAND.fullTitle} bridges the gap
          between public product discovery and confidential B2B pricing.
        </p>
      </section>
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h2 className="font-bold text-lg text-slate-900">Built for Reliability &amp; Ownership</h2>
        <p>
          Every registered shop runs in a strict tenant-isolated boundary with server-authoritative
          pricing, immutable quotation snapshots, and clean PDF generation—ensuring your business
          data and customer enquiries stay private and accurate.
        </p>
      </section>
    </PageContainer>
  );
}

export function SmartQuoteContactPage() {
  return (
    <PageContainer
      eyebrow={SMARTQUOTE_BRAND.fullTitle}
      title="Contact Us"
      subtitle="Reach the SmartQuote & Palnadu.dev team for onboarding assistance, enterprise enquiries, or technical support."
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-2">
          <h2 className="font-bold text-base text-slate-900">General &amp; Sales Enquiries</h2>
          <p className="text-slate-600">
            Questions about onboarding your business or multi-shop setups.
          </p>
          <p className="pt-1 font-semibold text-emerald-800">
            <a href={`mailto:${SMARTQUOTE_BRAND.contactEmail}`} className="hover:underline">
              {SMARTQUOTE_BRAND.contactEmail}
            </a>
          </p>
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-2">
          <h2 className="font-bold text-base text-slate-900">Technical Support</h2>
          <p className="text-slate-600">
            Need help configuring your catalogue, CSV imports, or quotation terms?
          </p>
          <p className="pt-1 font-semibold text-emerald-800">
            <a href={`mailto:${SMARTQUOTE_BRAND.supportEmail}`} className="hover:underline">
              {SMARTQUOTE_BRAND.supportEmail}
            </a>
          </p>
        </section>
      </div>
      <section className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-6 space-y-3">
        <h2 className="font-bold text-base text-emerald-950">Ready to get started right away?</h2>
        <p className="text-emerald-900">
          Shop owners can self-register, configure their storefront profile, and start publishing
          products immediately.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <a
            href="/register"
            className="touch-target rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-sm text-white hover:bg-emerald-800"
          >
            Register Your Shop
          </a>
          <a
            href="/support"
            className="touch-target rounded-lg border border-emerald-300 bg-white px-4 py-2 font-semibold text-sm text-emerald-900 hover:bg-emerald-50"
          >
            View Support &amp; FAQs
          </a>
        </div>
      </section>
    </PageContainer>
  );
}

export function SmartQuoteSupportPage() {
  return (
    <PageContainer
      eyebrow={SMARTQUOTE_BRAND.fullTitle}
      title="Support & Getting Started"
      subtitle="Step-by-step onboarding instructions and answers to common shop owner and customer questions."
    >
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-bold text-lg text-slate-900">Shop Owner Onboarding Checklist</h2>
        <ol className="space-y-3">
          {GETTING_STARTED_STEPS.map((step) => (
            <li key={step.step} className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-xs text-emerald-800">
                {step.step}
              </span>
              <div>
                <p className="font-semibold text-slate-900">{step.title}</p>
                <p className="text-slate-600">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h2 className="font-bold text-lg text-slate-900">Frequently Asked Questions</h2>
        <div className="divide-y divide-slate-200">
          {FAQ_ITEMS.map((faq) => (
            <details key={faq.question} className="py-3">
              <summary className="cursor-pointer font-semibold text-slate-900">
                {faq.question}
              </summary>
              <p className="mt-2 text-slate-600">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </PageContainer>
  );
}
