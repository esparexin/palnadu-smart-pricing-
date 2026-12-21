'use client';

import type {
  BrandResponse,
  CategoryResponse,
  PublicAttributeFacet,
  SpecFilterMap,
} from '@palnadu/contracts';
import { CatalogueFilterContent } from './catalogue-filter-tree';

/** Docked collapsible desktop filter sidebar using shared category, brand, and attribute controls. */
export function CatalogueFilterSidebar({
  open,
  categories,
  brands,
  facets,
  selectedCategory,
  selectedBrand,
  selectedSpecs,
  onSelectCategory,
  onSelectBrand,
  onToggleSpec,
  onClearAll,
  onCollapse,
}: {
  open: boolean;
  categories: CategoryResponse[];
  brands: Pick<BrandResponse, 'id' | 'name' | 'slug'>[];
  facets: PublicAttributeFacet[];
  selectedCategory: string;
  selectedBrand: string;
  selectedSpecs: SpecFilterMap;
  onSelectCategory: (slug: string) => void;
  onSelectBrand: (slug: string) => void;
  onToggleSpec: (slug: string, value: string) => void;
  onClearAll: () => void;
  onCollapse?: () => void;
}) {
  if (!open) return null;
  const hasFilters = Boolean(
    selectedBrand ||
    (categories.length > 1 && selectedCategory) ||
    Object.keys(selectedSpecs).length > 0,
  );

  return (
    <aside
      aria-label="Product filters"
      className="hidden lg:sticky lg:top-20 lg:block lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:rounded-xl lg:border lg:border-line lg:bg-surface-card lg:p-3.5"
    >
      <div className="mb-3 flex items-center justify-between border-b border-line pb-2">
        <h2 className="text-xs font-bold uppercase tracking-wide text-ink">Filters</h2>
        <div className="flex items-center gap-2.5">
          {hasFilters && (
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-semibold text-accent hover:underline"
            >
              Clear
            </button>
          )}
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              aria-label="Hide filters sidebar"
              className="text-xs font-medium text-ink-muted hover:text-ink"
            >
              Hide
            </button>
          )}
        </div>
      </div>
      <CatalogueFilterContent
        categories={categories}
        brands={brands}
        facets={facets}
        selectedCategory={selectedCategory}
        selectedBrand={selectedBrand}
        selectedSpecs={selectedSpecs}
        onSelectCategory={onSelectCategory}
        onSelectBrand={onSelectBrand}
        onToggleSpec={onToggleSpec}
      />
    </aside>
  );
}
