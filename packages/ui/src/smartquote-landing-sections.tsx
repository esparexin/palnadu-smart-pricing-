import React from 'react';
import { BEFORE_AFTER_ROWS, CORE_FEATURES } from './smartquote-content';
import { SmartQuoteIcon, type SmartQuoteIconName } from './smartquote-icons';

const FEATURE_ICONS: readonly SmartQuoteIconName[] = ['storefront', 'list', 'shield', 'upload'];

export function LandingComparisonSection() {
  return (
    <section id="comparison" className="border-t border-slate-200 bg-white py-6 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Before SmartQuote vs. After SmartQuote
        </h2>

        <div className="mt-4 grid grid-cols-1 gap-2.5 md:hidden">
          {BEFORE_AFTER_ROWS.map((row) => (
            <div
              key={row.area}
              className="sq-reveal rounded-xl border border-slate-200 bg-slate-50 p-3.5"
            >
              <h3 className="text-sm font-bold text-slate-900">{row.area}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                <strong className="text-red-800">Before:</strong> {row.before}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                <strong className="text-emerald-800">After:</strong> {row.after}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 hidden overflow-hidden rounded-xl border border-slate-200 bg-white md:block">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Area
                </th>
                <th scope="col" className="px-4 py-3 text-red-800">
                  Before
                </th>
                <th scope="col" className="px-4 py-3 text-emerald-800">
                  After SmartQuote
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {BEFORE_AFTER_ROWS.map((row) => (
                <tr key={row.area}>
                  <th scope="row" className="px-4 py-3 font-semibold text-slate-900">
                    {row.area}
                  </th>
                  <td className="px-4 py-3 text-slate-600">{row.before}</td>
                  <td className="bg-emerald-50/40 px-4 py-3 font-medium text-emerald-950">
                    {row.after}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export function LandingFeaturesAndFaqSections({
  registerHref = '/register',
}: {
  registerHref?: string;
}) {
  return (
    <section id="features" className="border-t border-slate-200 bg-slate-50 py-6 sm:py-10">
      <div className="mx-auto max-w-7xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Key Features
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            {CORE_FEATURES.map((feature, idx) => (
              <div
                key={feature.title}
                className="sq-card sq-reveal flex flex-col rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4"
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-50">
                    <SmartQuoteIcon name={FEATURE_ICONS[idx] ?? 'storefront'} />
                  </span>
                  <h3 className="text-xs font-semibold text-slate-900 sm:text-sm">
                    {feature.title}
                  </h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="sq-reveal flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-bold text-slate-900">Ready to launch your shop?</p>
            <p className="text-xs text-slate-600">
              Create your shop page or check common questions on our Contact Us page.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={registerHref}
              className="touch-target rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 sm:text-sm"
            >
              Register Your Shop
            </a>
            <a
              href="/contact#faq"
              className="touch-target rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 sm:text-sm"
            >
              Questions &amp; Contact
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
