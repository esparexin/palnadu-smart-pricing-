import React from 'react';
import { BEFORE_AFTER_ROWS, CORE_FEATURES, REAL_WORLD_USE_CASES } from './smartquote-content';
import { LandingFaqSection } from './smartquote-landing-faq';

export function LandingComparisonSection() {
  return (
    <section id="comparison" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="max-w-2xl">
        <h2 className="font-bold text-2xl text-slate-900 tracking-tight sm:text-3xl">
          Before SmartQuote vs. After SmartQuote
        </h2>
        <p className="mt-2 text-sm text-slate-600 sm:text-base">
          See how structured catalogues and immutable quotation snapshots eliminate daily sales
          friction.
        </p>
      </div>

      <div className="mt-8 space-y-4 md:hidden">
        {BEFORE_AFTER_ROWS.map((row) => (
          <div key={row.area} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="font-bold text-sm text-slate-900">{row.area}</h3>
            <div className="mt-3 space-y-2 text-xs">
              <div className="rounded-lg border border-red-100 bg-red-50/70 p-2.5 text-red-900">
                <strong className="block font-semibold">Before:</strong> {row.before}
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-2.5 text-emerald-950">
                <strong className="block font-semibold">After SmartQuote:</strong> {row.after}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-700 uppercase">
            <tr>
              <th scope="col" className="px-6 py-4">
                Workflow Area
              </th>
              <th scope="col" className="px-6 py-4 text-red-800">
                Before SmartQuote
              </th>
              <th scope="col" className="px-6 py-4 text-emerald-800">
                After SmartQuote
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {BEFORE_AFTER_ROWS.map((row) => (
              <tr key={row.area}>
                <th scope="row" className="px-6 py-4 font-semibold text-slate-900 align-top">
                  {row.area}
                </th>
                <td className="px-6 py-4 text-slate-600 align-top">{row.before}</td>
                <td className="px-6 py-4 font-medium text-emerald-950 bg-emerald-50/40 align-top">
                  {row.after}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
      <section id="features" className="border-y border-slate-200 bg-white py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-bold text-2xl text-slate-900 tracking-tight sm:text-3xl">
            Built for Accuracy, Speed &amp; Multi-Shop Isolation
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="rounded-xl border border-slate-200 bg-slate-50 p-6"
              >
                <h3 className="font-semibold text-base text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <h2 className="font-bold text-2xl text-slate-900 tracking-tight sm:text-3xl">
          Real-World Use Cases
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {REAL_WORLD_USE_CASES.map((item) => (
            <article
              key={item.industry}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <h3 className="font-bold text-base text-slate-900">{item.industry}</h3>
              <p className="mt-2 text-sm text-slate-600">
                <strong className="text-slate-800">Challenge:</strong> {item.scenario}
              </p>
              <p className="mt-1.5 text-sm text-emerald-800">
                <strong>With SmartQuote:</strong> {item.outcome}
              </p>
            </article>
          ))}
        </div>
      </section>

      <LandingFaqSection registerHref={registerHref} />
    </>
  );
}
