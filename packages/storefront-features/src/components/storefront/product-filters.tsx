import React from 'react';
import {
  formatSpecificationLabel,
  formatSpecificationValue,
  type BrandResponse,
  type CategoryResponse,
  type PublicAttributeFacet,
  type SpecFilterMap,
} from '@palnadu/contracts';

export function CatalogueFilterTrigger({
  activeCount,
  open,
  onOpen,
  label = 'Filter',
}: {
  activeCount: number;
  open: boolean;
  onOpen: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label={activeCount > 0 ? `Filter products (${activeCount} active)` : 'Filter products'}
      onClick={onOpen}
      className={`sq-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[40px] ${
        activeCount > 0
          ? 'border-accent bg-accent-soft text-accent'
          : 'border-line bg-surface-card text-ink hover:border-line-strong'
      }`}
    >
      <svg
        className="h-4 w-4 shrink-0"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
        />
      </svg>
      <span className="max-[359px]:sr-only">{label}</span>
      {activeCount > 0 && (
        <span className="sq-tabular inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-white">
          {activeCount}
        </span>
      )}
    </button>
  );
}

export interface ActiveFiltersBarProps {
  categories: CategoryResponse[];
  brands: Pick<BrandResponse, 'id' | 'name' | 'slug'>[];
  facets?: PublicAttributeFacet[];
  selectedCategory: string;
  selectedBrand: string;
  selectedSpecs?: SpecFilterMap;
  query?: string;
  onClearCategory: () => void;
  onClearBrand: () => void;
  onClearSpec?: (slug: string, value: string) => void;
  onClearQuery?: () => void;
  onClearAll: () => void;
}

interface FilterChip {
  key: string;
  label: string;
  ariaLabel: string;
  onClear: () => void;
}

function buildSpecChips(
  selectedSpecs: SpecFilterMap,
  facets: PublicAttributeFacet[],
  onClearSpec?: (slug: string, value: string) => void,
): FilterChip[] {
  if (!onClearSpec) return [];
  const chips: FilterChip[] = [];
  for (const [slug, values] of Object.entries(selectedSpecs)) {
    const facet = facets.find((f) => f.slug === slug);
    const attrName = facet?.name ?? formatSpecificationLabel(slug);
    for (const value of values) {
      const valLabel =
        facet?.values.find((v) => v.value === value)?.label ??
        formatSpecificationValue(slug, value) ??
        value;
      chips.push({
        key: `spec-${slug}-${value}`,
        label: `${attrName}: ${valLabel}`,
        ariaLabel: `Remove ${attrName} filter: ${valLabel}`,
        onClear: () => onClearSpec(slug, value),
      });
    }
  }
  return chips;
}

/** Selected filters bar rendered only when at least one filter or query is active. */
export function ActiveFiltersBar({
  categories,
  brands,
  facets = [],
  selectedCategory,
  selectedBrand,
  selectedSpecs = {},
  query,
  onClearCategory,
  onClearBrand,
  onClearSpec,
  onClearQuery,
  onClearAll,
}: ActiveFiltersBarProps) {
  const chips: FilterChip[] = [];

  if (selectedCategory && categories.length > 1) {
    const label = categories.find((c) => c.slug === selectedCategory)?.name ?? selectedCategory;
    chips.push({
      key: 'category',
      label,
      ariaLabel: `Remove category filter: ${label}`,
      onClear: onClearCategory,
    });
  }
  if (selectedBrand) {
    const label = brands.find((b) => b.slug === selectedBrand)?.name ?? selectedBrand;
    chips.push({
      key: 'brand',
      label,
      ariaLabel: `Remove brand filter: ${label}`,
      onClear: onClearBrand,
    });
  }
  chips.push(...buildSpecChips(selectedSpecs, facets, onClearSpec));
  if (query && onClearQuery) {
    chips.push({
      key: 'query',
      label: `Search: ${query}`,
      ariaLabel: `Remove search query: ${query}`,
      onClear: onClearQuery,
    });
  }

  if (chips.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5" aria-label="Active filters">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={chip.onClear}
          aria-label={chip.ariaLabel}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-accent/40 bg-accent-soft px-2.5 text-xs font-semibold text-accent hover:bg-accent/15"
        >
          <span>{chip.label}</span>
          <span aria-hidden="true">&times;</span>
        </button>
      ))}
      {chips.length > 1 && (
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex min-h-[36px] items-center px-2 text-xs font-semibold text-accent hover:underline"
        >
          Clear Filters
        </button>
      )}
    </div>
  );
}
