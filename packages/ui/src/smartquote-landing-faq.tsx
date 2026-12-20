import React from 'react';
import { FAQ_ITEMS } from './smartquote-content';

export function LandingFaqSection({ registerHref = '/register' }: { registerHref?: string }) {
  return (
    <section
      id="faq"
      className="space-y-3 rounded-xl border border-line bg-surface-card p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-bold text-ink sm:text-lg">Frequently Asked Questions</h2>
        <a href={registerHref} className="text-xs font-semibold text-accent hover:underline">
          Register Your Shop &rarr;
        </a>
      </div>

      <div className="divide-y divide-line">
        {FAQ_ITEMS.map((faq) => (
          <details key={faq.question} className="group py-2.5">
            <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink">
              <span>{faq.question}</span>
              <span
                aria-hidden="true"
                className="shrink-0 text-ink-muted transition group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="pb-1 text-xs leading-relaxed text-ink-muted sm:text-sm">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
