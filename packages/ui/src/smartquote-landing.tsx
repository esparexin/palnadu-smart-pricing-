import React from 'react';
import { HERO_METRICS } from './smartquote-content';
import { SmartQuoteHowItWorksSection } from './smartquote-how-it-works';
import {
  LandingComparisonSection,
  LandingFeaturesAndFaqSections,
} from './smartquote-landing-sections';

export interface SmartQuoteLandingProps {
  registerHref?: string;
  storefrontsHref?: string;
}

export function SmartQuoteLanding({
  registerHref = '/register',
  storefrontsHref = '/storefronts',
}: SmartQuoteLandingProps) {
  return (
    <div>
      <section className="border-b border-line bg-surface-card">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8 lg:py-12">
          <div className="max-w-2xl text-left lg:mx-auto lg:text-center">
            <h1 className="text-[1.625rem] font-bold leading-[1.2] tracking-tight text-ink sm:text-4xl lg:text-[2.625rem] lg:leading-[1.12]">
              Online Product Catalogues &amp; Private Price Quotes
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-muted sm:text-base">
              Show your products online without displaying prices. Customers pick the items they
              want, and you send clean PDF quotes in minutes.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center lg:justify-center">
              <a
                href={registerHref}
                className="sq-press touch-target rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Register Your Shop
              </a>
              <a
                href={storefrontsHref}
                className="sq-press touch-target rounded-md border border-line-strong bg-surface-card px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface"
              >
                Browse Storefronts
              </a>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-1 gap-2.5 border-t border-line pt-4 sm:grid-cols-3 sm:gap-6 lg:text-center">
            {HERO_METRICS.map((item) => (
              <div key={item.label} className="flex items-baseline justify-between gap-3 sm:block">
                <dt className="text-xs font-medium text-ink-muted">{item.label}</dt>
                <dd className="text-xs font-semibold text-ink sm:mt-0.5 sm:text-sm">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <SmartQuoteHowItWorksSection />

      <LandingComparisonSection />
      <LandingFeaturesAndFaqSections registerHref={registerHref} />
    </div>
  );
}
