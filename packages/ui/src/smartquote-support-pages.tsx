import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { GETTING_STARTED_STEPS } from './smartquote-content';
import { SmartQuoteIcon } from './smartquote-icons';
import { LandingFaqSection } from './smartquote-landing-faq';
import { PageContainer } from './smartquote-legal-pages';

export function SmartQuoteContactPage() {
  return (
    <PageContainer
      title="Contact Us"
      subtitle="Get help with onboarding, product imports, or common questions."
    >
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <section className="sq-card sq-reveal flex flex-col justify-between space-y-1.5 rounded-xl border border-line bg-surface-card p-3.5 sm:p-4">
          <div>
            <div className="flex items-center gap-1.5">
              <SmartQuoteIcon name="mail" />
              <h2 className="text-xs font-bold text-ink sm:text-sm">Sales &amp; Onboarding</h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">Questions about setting up your shop.</p>
          </div>
          <p className="pt-1 font-semibold text-accent">
            <a
              href={`mailto:${SMARTQUOTE_BRAND.contactEmail}`}
              className="break-all text-xs hover:underline sm:text-sm"
            >
              {SMARTQUOTE_BRAND.contactEmail}
            </a>
          </p>
        </section>
        <section className="sq-card sq-reveal flex flex-col justify-between space-y-1.5 rounded-xl border border-line bg-surface-card p-3.5 sm:p-4">
          <div>
            <div className="flex items-center gap-1.5">
              <SmartQuoteIcon name="mail" />
              <h2 className="text-xs font-bold text-ink sm:text-sm">Technical Support</h2>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Help with catalogues, CSV imports, or quotes.
            </p>
          </div>
          <p className="pt-1 font-semibold text-accent">
            <a
              href={`mailto:${SMARTQUOTE_BRAND.supportEmail}`}
              className="break-all text-xs hover:underline sm:text-sm"
            >
              {SMARTQUOTE_BRAND.supportEmail}
            </a>
          </p>
        </section>
      </div>

      <LandingFaqSection />

      <section className="flex flex-col items-start justify-between gap-3 rounded-xl border border-line bg-accent-soft p-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-sm font-bold text-ink">Ready to get started?</h2>
          <p className="text-xs text-ink-muted">Create your shop account and add products today.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/register"
            className="touch-target rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            Register Your Shop
          </a>
          <a
            href="/support"
            className="touch-target rounded-lg border border-line bg-surface-card px-4 py-2 text-xs font-semibold text-ink hover:bg-surface"
          >
            Setup Guide
          </a>
        </div>
      </section>
    </PageContainer>
  );
}

export function SmartQuoteSupportPage() {
  return (
    <PageContainer title="Support" subtitle="Quick setup steps and helpful resources.">
      <section className="space-y-3 rounded-xl border border-line bg-surface-card p-4 sm:p-5">
        <h2 className="text-base font-bold text-ink">Getting Started</h2>
        <ol className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {GETTING_STARTED_STEPS.map((step) => (
            <li key={step.step} className="rounded-lg border border-line bg-surface p-3 sm:p-3.5">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                  {step.step}
                </span>
                <h3 className="text-xs font-semibold text-ink sm:text-sm">{step.title}</h3>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-ink-muted sm:text-sm">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      <section className="flex flex-col items-start justify-between gap-3 rounded-xl border border-line bg-surface-card p-4 sm:flex-row sm:items-center sm:p-5">
        <div>
          <h2 className="text-sm font-bold text-ink sm:text-base">Have a question?</h2>
          <p className="text-xs text-ink-muted sm:text-sm">
            Browse answers to common questions or email our support team.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/contact#faq"
            className="touch-target rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover sm:text-sm"
          >
            View FAQs &amp; Contact
          </a>
          <a
            href="/about#how-it-works"
            className="touch-target rounded-lg border border-line bg-surface-card px-4 py-2 text-xs font-semibold text-ink hover:bg-surface sm:text-sm"
          >
            How It Works
          </a>
        </div>
      </section>
    </PageContainer>
  );
}
