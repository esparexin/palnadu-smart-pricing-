import React from 'react';
import { HERO_METRICS, WORKFLOW_STEPS } from './smartquote-content';
import { SmartQuoteIcon, type SmartQuoteIconName } from './smartquote-icons';
import {
  LandingComparisonSection,
  LandingFeaturesAndFaqSections,
} from './smartquote-landing-sections';

export interface SmartQuoteLandingProps {
  registerHref?: string;
  storefrontsHref?: string;
}

const METRIC_ICONS: readonly SmartQuoteIconName[] = ['lock', 'link', 'document'];

export function SmartQuoteLanding({
  registerHref = '/register',
  storefrontsHref = '/storefronts',
}: SmartQuoteLandingProps) {
  return (
    <div>
      <section className="border-b border-line bg-surface-card">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-4xl">
              Online Product Catalogues &amp; Private Quotations
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-muted sm:text-base">
              Share your products online without showing prices, collect structured requests, and
              send accurate PDF quotes in minutes.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-center">
              <a
                href={registerHref}
                className="touch-target justify-center rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Register Your Shop
              </a>
              <a
                href={storefrontsHref}
                className="touch-target justify-center rounded-lg border border-slate-300 bg-surface-card px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface"
              >
                Browse Storefronts
              </a>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 divide-y divide-line rounded-xl border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {HERO_METRICS.map((item, idx) => (
              <div key={item.label} className="px-4 py-3 text-left sm:text-center">
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  <SmartQuoteIcon name={METRIC_ICONS[idx] ?? 'document'} />
                  <span>{item.label}</span>
                </p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            How It Works
          </h2>
          <a
            href="/about#how-it-works"
            className="text-xs font-semibold text-accent hover:underline"
          >
            Learn more about us &rarr;
          </a>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => (
            <div
              key={item.step}
              className="sq-card sq-reveal flex flex-col rounded-xl border border-line bg-surface-card p-3.5 sm:p-4"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-accent text-xs font-bold text-white sm:h-7 sm:w-7">
                  {item.step}
                </span>
                <h3 className="text-xs font-semibold text-ink sm:text-sm">{item.title}</h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink-muted sm:text-sm">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <LandingComparisonSection />
      <LandingFeaturesAndFaqSections registerHref={registerHref} />
    </div>
  );
}
