import React from 'react';
import { FAQ_ITEMS, GETTING_STARTED_STEPS } from './smartquote-content';

export function LandingFaqSection({ registerHref = '/register' }: { registerHref?: string }) {
  return (
    <section id="faq" className="border-t border-slate-200 bg-white py-12 sm:py-16">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <h2 className="font-bold text-2xl text-slate-900 tracking-tight">Getting Started</h2>
          <p className="mt-2 text-sm text-slate-600">Launch your branded storefront in minutes.</p>
          <ol className="mt-6 space-y-4">
            {GETTING_STARTED_STEPS.map((step) => (
              <li key={step.step} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-xs text-emerald-800">
                  {step.step}
                </span>
                <div>
                  <h3 className="font-semibold text-sm text-slate-900">{step.title}</h3>
                  <p className="mt-0.5 text-sm text-slate-600">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={registerHref}
              className="touch-target rounded-lg bg-emerald-700 px-5 py-2.5 font-semibold text-sm text-white hover:bg-emerald-800"
            >
              Create Your Shop Account
            </a>
            <a
              href="/support"
              className="touch-target rounded-lg border border-slate-300 bg-white px-5 py-2.5 font-semibold text-sm text-slate-800 hover:bg-slate-50"
            >
              Read Support Guide
            </a>
          </div>
        </div>

        <div>
          <h2 className="font-bold text-2xl text-slate-900 tracking-tight">
            Frequently Asked Questions
          </h2>
          <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50">
            {FAQ_ITEMS.map((faq) => (
              <details key={faq.question} className="group p-4">
                <summary className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4 font-semibold text-sm text-slate-900 list-none">
                  <span>{faq.question}</span>
                  <span
                    aria-hidden="true"
                    className="shrink-0 text-slate-500 transition group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
