import React from 'react';
import { FAQ_ITEMS } from './smartquote-content';

export function LandingFaqSection({ registerHref = '/register' }: { registerHref?: string }) {
  return (
    <section
      id="faq"
      className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-slate-900 sm:text-lg">
          Frequently Asked Questions
        </h2>
        <a href={registerHref} className="text-xs font-semibold text-emerald-700 hover:underline">
          Register Your Shop &rarr;
        </a>
      </div>

      <div className="divide-y divide-slate-200">
        {FAQ_ITEMS.map((faq) => (
          <details key={faq.question} className="group py-2.5">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900">
              <span>{faq.question}</span>
              <span
                aria-hidden="true"
                className="shrink-0 text-slate-500 transition group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="pb-1 text-xs leading-relaxed text-slate-600 sm:text-sm">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
