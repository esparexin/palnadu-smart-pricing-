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
        <section className="sq-card sq-reveal space-y-1.5 rounded-xl border border-line bg-surface-card p-3.5 sm:p-5">
          <div className="flex items-center gap-2">
            <SmartQuoteIcon name="shield" />
            <h2 className="text-xs font-bold text-ink sm:text-base">Why SmartQuote</h2>
          </div>
          <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">
            Share products online while keeping rates private until you send an official quote.
          </p>
        </section>
        <section className="sq-card sq-reveal space-y-1.5 rounded-xl border border-line bg-surface-card p-3.5 sm:p-5">
          <div className="flex items-center gap-2">
            <SmartQuoteIcon name="storefront" />
            <h2 className="text-xs font-bold text-ink sm:text-base">Separate Shops</h2>
          </div>
          <p className="text-xs leading-relaxed text-ink-muted sm:text-sm">
            Each shop keeps its own catalogue, branding, pricing, and quotation PDFs isolated.
          </p>
        </section>
      </div>

      <section
        id="how-it-works"
        className="space-y-3 rounded-xl border border-line bg-surface-card p-4 sm:p-5"
      >
        <h2 className="text-base font-bold text-ink sm:text-lg">How It Works</h2>
        <ol className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {WORKFLOW_STEPS.map((item) => (
            <li
              key={item.step}
              className="sq-reveal rounded-lg border border-line bg-surface p-3 sm:p-3.5"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-accent text-xs font-bold text-white">
                  {item.step}
                </span>
                <h3 className="text-xs font-semibold text-ink sm:text-sm">{item.title}</h3>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-sm">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col items-start justify-between gap-3 rounded-xl border border-line bg-accent-soft p-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-bold text-ink">Explore SmartQuote</h2>
          <p className="text-xs text-ink-muted">
            Browse active shops or register your business in minutes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/storefronts"
            className="touch-target rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            Browse Storefronts
          </a>
          <a
            href="/contact"
            className="touch-target rounded-lg border border-line bg-surface-card px-4 py-2 text-xs font-semibold text-ink hover:bg-surface"
          >
            Contact Us
          </a>
        </div>
      </section>
    </PageContainer>
  );
}
