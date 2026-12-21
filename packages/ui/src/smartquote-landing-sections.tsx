import React from 'react';
import { BEFORE_AFTER_ROWS, CORE_FEATURES } from './smartquote-content';

export function LandingComparisonSection() {
  return (
    <section id="comparison" className="border-t border-line bg-surface-card py-5 sm:py-8">
      <div className="sq-scroll-settle mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-lg font-bold tracking-tight text-ink sm:text-2xl">
          Before SmartQuote vs. After SmartQuote
        </h2>

        <dl className="mt-4 divide-y divide-line border-y border-line md:hidden">
          {BEFORE_AFTER_ROWS.map((row) => (
            <div key={row.area} className="space-y-1 py-3.5">
              <dt className="text-sm font-semibold text-ink">{row.area}</dt>
              <dd className="text-xs leading-relaxed text-ink-muted">Before: {row.before}</dd>
              <dd className="text-xs font-medium leading-relaxed text-ink">
                <span className="font-semibold text-accent">After:</span> {row.after}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-5 hidden border-y border-line md:block">
          <table className="min-w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs font-semibold text-ink-muted">
                <th scope="col" className="w-1/5 py-3 pr-4">
                  Area
                </th>
                <th scope="col" className="w-2/5 px-4 py-3">
                  Before
                </th>
                <th scope="col" className="w-2/5 py-3 pl-4 text-accent">
                  After SmartQuote
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {BEFORE_AFTER_ROWS.map((row) => (
                <tr key={row.area}>
                  <th scope="row" className="py-3.5 pr-4 align-top font-semibold text-ink">
                    {row.area}
                  </th>
                  <td className="px-4 py-3.5 align-top text-ink-muted">{row.before}</td>
                  <td className="py-3.5 pl-4 align-top font-medium text-ink">{row.after}</td>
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
    <>
      <section id="features" className="border-t border-line bg-surface py-5 sm:py-8">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-lg font-bold tracking-tight text-ink sm:text-2xl">Key Features</h2>
          <div className="mt-4 grid grid-cols-1 divide-y divide-line border-y border-line sm:grid-cols-2 sm:gap-x-8 sm:gap-y-6 sm:divide-y-0 sm:border-0 lg:grid-cols-4">
            {CORE_FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="py-3.5 sm:border-t sm:border-line sm:py-0 sm:pt-4"
              >
                <h3 className="text-sm font-semibold text-ink">{feature.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-surface-card py-5 sm:py-8">
        <div className="sq-scroll-settle mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <h2 className="text-base font-bold text-ink sm:text-lg">Ready to launch your shop?</h2>
            <p className="mt-1 text-xs text-ink-muted sm:text-sm">
              Set up your shop page in minutes or contact our team with questions.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <a
              href={registerHref}
              className="sq-press touch-target rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Register Your Shop
            </a>
            <a
              href="/contact#faq"
              className="sq-press touch-target rounded-md border border-line-strong bg-surface-card px-5 py-2.5 text-sm font-semibold text-ink hover:bg-surface"
            >
              Questions &amp; Contact
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
