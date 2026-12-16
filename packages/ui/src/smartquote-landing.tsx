import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { HERO_METRICS, WORKFLOW_STEPS } from './smartquote-content';
import {
  LandingComparisonSection,
  LandingFeaturesAndFaqSections,
} from './smartquote-landing-sections';

export interface SmartQuoteLandingProps {
  loginHref?: string;
  registerHref?: string;
  storefrontsHref?: string;
}

export function SmartQuoteLanding({
  loginHref = '/login',
  registerHref = '/register',
  storefrontsHref = '/storefronts',
}: SmartQuoteLandingProps) {
  return (
    <div>
      <section className="border-b border-slate-200 bg-gradient-to-b from-white to-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-semibold text-xs text-emerald-800">
              {SMARTQUOTE_BRAND.fullTitle}
            </p>
            <h1 className="mt-4 font-bold text-3xl text-slate-900 tracking-tight sm:text-5xl">
              Turn Your Product Catalogue Into Instant, Confidential Quotations
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed sm:text-lg">
              {SMARTQUOTE_BRAND.description}
            </p>
            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
              <a
                href={registerHref}
                className="touch-target justify-center rounded-lg bg-emerald-700 px-6 py-3 font-semibold text-sm text-white shadow-sm transition hover:bg-emerald-800"
              >
                Register Your Shop
              </a>
              <a
                href={loginHref}
                className="touch-target justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-sm text-slate-800 shadow-sm transition hover:bg-slate-50"
              >
                Shop Owner Sign In
              </a>
              <a
                href={storefrontsHref}
                className="touch-target justify-center rounded-lg border border-transparent px-5 py-3 font-semibold text-sm text-emerald-700 transition hover:bg-emerald-50"
              >
                Browse Live Storefronts &rarr;
              </a>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {HERO_METRICS.map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm"
              >
                <p className="font-semibold text-xs text-slate-500 uppercase tracking-wider">
                  {item.label}
                </p>
                <p className="mt-1.5 font-bold text-base text-slate-900">{item.value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-bold text-lg text-slate-900">What is SmartQuote?</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              SmartQuote is a multi-shop digital catalogue and B2B/B2C quotation platform built by{' '}
              {SMARTQUOTE_BRAND.poweredBy}. It replaces scattered PDFs and manual quotation sheets
              with a live branded storefront and server-authoritative quoting workflow.
            </p>
          </article>
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-bold text-lg text-slate-900">Who is it designed for?</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Designed for distributors, hardware &amp; electrical wholesalers, CCTV &amp; security
              integrators, IT &amp; mobile dealers, and commercial suppliers whose prices depend on
              volume, configuration, or customer relationship.
            </p>
          </article>
          <article className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="font-bold text-lg text-slate-900">Why is it needed?</h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Publishing fixed prices online exposes dealer margins, while hiding catalogues slows
              down sales. SmartQuote lets buyers browse exact specs and request quotes while keeping
              rates confidential until you issue a formal quotation.
            </p>
          </article>
        </div>
      </section>

      <section id="how-it-works" className="border-y border-slate-200 bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-bold text-2xl text-slate-900 tracking-tight sm:text-3xl">
              How SmartQuote Works
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Go from spreadsheet chaos to a live tenant-isolated storefront and PDF quote workflow
              in four simple steps.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-5"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 font-bold text-xs text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 font-semibold text-base text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <LandingComparisonSection />
      <LandingFeaturesAndFaqSections registerHref={registerHref} />
    </div>
  );
}
