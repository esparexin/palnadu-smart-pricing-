import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';

export function PageContainer({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <header className="space-y-1 border-b border-slate-200 pb-4">
        {eyebrow && <p className="text-xs font-medium text-emerald-700">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        <p className="text-sm text-slate-600">{subtitle}</p>
      </header>
      <div className="space-y-4 text-sm leading-relaxed text-slate-700">{children}</div>
    </div>
  );
}

export function SmartQuotePrivacyPage() {
  return (
    <PageContainer
      eyebrow={`Version ${SMARTQUOTE_BRAND.legalVersions.PRIVACY}`}
      title="Privacy Policy"
      subtitle={`How ${SMARTQUOTE_BRAND.fullTitle} handles shop and customer information.`}
    >
      <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-base font-bold text-slate-900">1. Shop Data Isolation</h2>
        <p>
          Each shop owns its catalogue, private pricing, branding, and customer requests. Shop data
          is kept isolated from every other shop.
        </p>
        <h2 className="pt-2 text-base font-bold text-slate-900">2. Customer Quote Requests</h2>
        <p>
          Contact details submitted in a quote basket are shared only with the shop you requested a
          quote from. Guest sessions use signed, shop-scoped HttpOnly cookies.
        </p>
        <h2 className="pt-2 text-base font-bold text-slate-900">3. Security &amp; Contact</h2>
        <p>
          Passwords and session tokens are protected with cryptographic hashing. For privacy
          questions, email{' '}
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
      eyebrow={`Version ${SMARTQUOTE_BRAND.legalVersions.TERMS}`}
      title="Terms and Conditions"
      subtitle={`Terms for using ${SMARTQUOTE_BRAND.fullTitle} storefronts and dashboards.`}
    >
      <section className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-base font-bold text-slate-900">1. Shop Owner Responsibilities</h2>
        <p>
          Shop owners are responsible for their business details, product descriptions, image
          rights, tax details (GSTIN), and quotation terms.
        </p>
        <h2 className="pt-2 text-base font-bold text-slate-900">2. Quote Requests</h2>
        <p>
          A submitted basket is an enquiry, not a binding order, until the shop issues a formal
          quotation under its terms.
        </p>
        <h2 className="pt-2 text-base font-bold text-slate-900">3. Acceptable Use</h2>
        <p>
          Users must not attempt unauthorized access or abuse public enquiry endpoints. Contact{' '}
          <a
            href={`mailto:${SMARTQUOTE_BRAND.supportEmail}`}
            className="font-medium text-emerald-700 underline"
          >
            {SMARTQUOTE_BRAND.supportEmail}
          </a>{' '}
          with questions.
        </p>
      </section>
    </PageContainer>
  );
}
