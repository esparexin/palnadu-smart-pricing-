import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';

export function PageContainer({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <header className="space-y-2 border-b border-slate-200 pb-6">
        <p className="font-semibold text-xs text-emerald-700 uppercase tracking-wider">{eyebrow}</p>
        <h1 className="font-bold text-3xl text-slate-900 tracking-tight sm:text-4xl">{title}</h1>
        <p className="text-base text-slate-600 leading-relaxed">{subtitle}</p>
      </header>
      <div className="space-y-6 text-sm text-slate-700 leading-relaxed">{children}</div>
    </div>
  );
}

export function SmartQuotePrivacyPage() {
  return (
    <PageContainer
      eyebrow={`Privacy Policy • Version ${SMARTQUOTE_BRAND.legalVersions.PRIVACY}`}
      title="Privacy Policy"
      subtitle={`How ${SMARTQUOTE_BRAND.fullTitle} collects, isolates, and protects shop and customer quotation information.`}
    >
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h2 className="font-bold text-base text-slate-900">1. Data Ownership &amp; Isolation</h2>
        <p>
          Each registered shop controls its own catalogue, private pricing, branding, and customer
          enquiries. Data is strictly isolated per shop tenant on both API and database boundaries.
        </p>
        <h2 className="pt-2 font-bold text-base text-slate-900">2. Customer Enquiry Data</h2>
        <p>
          Customer contact details submitted in a quote basket are shared exclusively with the
          target shop to prepare and deliver requested quotations. Cookie-based guest sessions are
          scoped per shop and stored as signed HttpOnly cookies.
        </p>
        <h2 className="pt-2 font-bold text-base text-slate-900">3. Security &amp; Contact</h2>
        <p>
          Account credentials are stored using salted cryptographic password hashes, and session
          tokens are hashed server-side. For privacy requests, contact{' '}
          <a
            href={`mailto:${SMARTQUOTE_BRAND.supportEmail}`}
            className="font-medium text-emerald-700 underline"
          >
            {SMARTQUOTE_BRAND.supportEmail}
          </a>
          .
        </p>
      </section>
    </PageContainer>
  );
}

export function SmartQuoteTermsPage() {
  return (
    <PageContainer
      eyebrow={`Terms & Conditions • Version ${SMARTQUOTE_BRAND.legalVersions.TERMS}`}
      title="Terms and Conditions"
      subtitle={`Governing terms for using ${SMARTQUOTE_BRAND.fullTitle} storefronts, dashboards, and quotation services.`}
    >
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <h2 className="font-bold text-base text-slate-900">1. Shop Owner Responsibilities</h2>
        <p>
          Shop owners are responsible for the accuracy of their registered business details,
          catalogue descriptions, image commercial usage rights, tax identifiers (GSTIN), and
          quotation terms.
        </p>
        <h2 className="pt-2 font-bold text-base text-slate-900">
          2. Quotations &amp; Commercial Terms
        </h2>
        <p>
          Quotation requests submitted through a storefront constitute an enquiry, not a binding
          sale contract, until formally issued and confirmed under the respective shop&apos;s
          published quotation terms.
        </p>
        <h2 className="pt-2 font-bold text-base text-slate-900">3. Acceptable Platform Use</h2>
        <p>
          Accounts must not attempt unauthorized cross-shop access, automated scraping, or abuse of
          public enquiry endpoints. Support enquiries can be sent to{' '}
          <a
            href={`mailto:${SMARTQUOTE_BRAND.supportEmail}`}
            className="font-medium text-emerald-700 underline"
          >
            {SMARTQUOTE_BRAND.supportEmail}
          </a>
          .
        </p>
      </section>
    </PageContainer>
  );
}
