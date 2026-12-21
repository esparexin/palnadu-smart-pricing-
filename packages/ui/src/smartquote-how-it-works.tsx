'use client';

import React from 'react';
import { WORKFLOW_STEPS } from './smartquote-content';
import { useHorizontalScrollIndex } from './use-horizontal-scroll-index';

/**
 * Horizontal snap-scroll workflow strip on mobile with real scroll-position
 * step readout, adapting into a 4-column editorial hairline grid on desktop.
 */
export function SmartQuoteHowItWorksSection() {
  const { containerRef, activeIndex } = useHorizontalScrollIndex<HTMLOListElement>(
    WORKFLOW_STEPS.length,
  );
  const currentStep = String(activeIndex + 1).padStart(2, '0');
  const totalSteps = String(WORKFLOW_STEPS.length).padStart(2, '0');

  return (
    <section id="how-it-works" className="mx-auto max-w-6xl py-5 sm:py-8">
      <div className="flex items-baseline justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-baseline gap-2.5">
          <h2 className="text-lg font-bold tracking-tight text-ink sm:text-2xl">How It Works</h2>
          <span
            aria-hidden="true"
            className="sq-tabular font-mono text-xs text-ink-muted lg:hidden"
          >
            {currentStep}/{totalSteps}
          </span>
        </div>
        <a
          href="/about#how-it-works"
          className="inline-flex min-h-[44px] items-center text-xs font-semibold text-accent hover:underline sm:text-sm"
        >
          Learn more &rarr;
        </a>
      </div>

      <ol
        ref={containerRef}
        className="sq-snap-x sq-no-scrollbar mt-2.5 flex gap-3 overflow-x-auto px-4 pb-1 sm:px-6 lg:mt-5 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-8 lg:pb-0"
      >
        {WORKFLOW_STEPS.map((item, index) => {
          const isCurrent = index === activeIndex;
          return (
            <li
              key={item.step}
              data-active={isCurrent ? 'true' : undefined}
              className={`sq-snap-start w-[78%] shrink-0 rounded-lg border bg-surface-card p-4 transition-colors duration-150 sm:w-[46%] lg:w-auto lg:rounded-none lg:border-0 lg:border-t lg:border-line lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-4 ${
                isCurrent ? 'border-line-strong' : 'border-line'
              }`}
            >
              <span className="sq-tabular font-mono text-xs font-semibold text-accent">
                0{item.step}
              </span>
              <h3 className="mt-1 text-sm font-semibold text-ink">{item.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted sm:text-sm">
                {item.description}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
