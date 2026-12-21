'use client';

import type { PublicAttributeFacet, SpecFilterMap } from '@palnadu/contracts';

interface CatalogueFilterFacetsProps {
  facets: PublicAttributeFacet[];
  selectedSpecs: SpecFilterMap;
  onToggleSpec: (slug: string, value: string) => void;
}

/** Collapsible technical attribute facet groups driven strictly by live backend facets. */
export function CatalogueFilterFacets({
  facets,
  selectedSpecs,
  onToggleSpec,
}: CatalogueFilterFacetsProps) {
  if (facets.length === 0) return null;

  return (
    <div className="space-y-3 border-t border-line pt-3">
      {facets.map((facet, idx) => {
        const selectedForAttr = selectedSpecs[facet.slug] ?? [];
        const defaultOpen = idx < 3 || selectedForAttr.length > 0;
        return (
          <details key={facet.slug} open={defaultOpen} className="group">
            <summary className="flex min-h-[36px] cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-ink-muted select-none hover:text-ink [&::-webkit-details-marker]:hidden">
              <span className="truncate">
                {facet.name}
                {selectedForAttr.length > 0 ? ` (${selectedForAttr.length})` : ''}
              </span>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-90"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </summary>

            <div className="mt-1 space-y-0.5">
              {facet.values.map((opt) => {
                const active = selectedForAttr.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleSpec(facet.slug, opt.value)}
                    className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-xs transition sm:text-sm ${
                      active
                        ? 'bg-accent-soft font-semibold text-accent'
                        : 'font-medium text-ink hover:bg-surface'
                    }`}
                  >
                    <span className="min-w-0 truncate">{opt.label}</span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span className="sq-tabular text-[11px] font-normal text-ink-muted">
                        {opt.count}
                      </span>
                      {active && <span aria-hidden="true">✓</span>}
                    </span>
                  </button>
                );
              })}
            </div>
          </details>
        );
      })}
    </div>
  );
}
