'use client';

import React, { useMemo, useState } from 'react';
import type {
  BrandResponse,
  CategoryResponse,
  PublicAttributeFacet,
  SpecFilterMap,
} from '@palnadu/contracts';
import { CategoryNodeRow } from './catalogue-category-node';
import { CatalogueFilterFacets } from './catalogue-filter-facets';
import { buildCategoryTreeIndex } from './catalogue-filter-index';

function optionBtnClass(active: boolean): string {
  return `flex min-h-[40px] w-full items-center justify-between rounded-lg px-2.5 text-left text-xs transition sm:text-sm ${
    active ? 'bg-accent-soft font-semibold text-accent' : 'font-medium text-ink hover:bg-surface'
  }`;
}

/**
 * Shared hierarchical category, brand, and dynamic technical attribute filter content
 * reused across Mobile Bottom Sheet, Tablet Slide-Over Drawer, and Desktop Collapsible Sidebar.
 */
export function CatalogueFilterContent({
  categories,
  brands,
  facets = [],
  selectedCategory,
  selectedBrand,
  selectedSpecs = {},
  onSelectCategory,
  onSelectBrand,
  onToggleSpec,
}: {
  categories: CategoryResponse[];
  brands: Pick<BrandResponse, 'id' | 'name' | 'slug'>[];
  facets?: PublicAttributeFacet[];
  selectedCategory: string;
  selectedBrand: string;
  selectedSpecs?: SpecFilterMap;
  onSelectCategory: (slug: string) => void;
  onSelectBrand: (slug: string) => void;
  onToggleSpec?: (slug: string, value: string) => void;
}) {
  const index = useMemo(() => buildCategoryTreeIndex(categories), [categories]);
  const selectedCatId = useMemo(
    () => categories.find((c) => c.slug === selectedCategory)?.id,
    [categories, selectedCategory],
  );
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const id of index.ancestorsBySlug.get(selectedCategory) ?? []) initial.add(id);
    if (categories.length <= 12) {
      for (const root of index.roots) initial.add(root.id);
    } else if (index.roots[0]) {
      initial.add(index.roots[0].id);
    }
    return initial;
  });

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {index.roots.length > 1 && (
        <fieldset className="space-y-1.5">
          <legend className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Categories
          </legend>
          <ul aria-label="Category filters" className="space-y-0.5">
            <li>
              <button
                type="button"
                aria-pressed={selectedCategory === ''}
                onClick={() => onSelectCategory('')}
                className={optionBtnClass(selectedCategory === '')}
              >
                <span>All categories</span>
                {selectedCategory === '' && <span aria-hidden="true">✓</span>}
              </button>
            </li>
            {index.roots.map((root) => (
              <CategoryNodeRow
                key={root.id}
                node={root}
                depth={0}
                selectedCategory={selectedCategory}
                selectedCatId={selectedCatId}
                index={index}
                expandedIds={expandedIds}
                onToggleExpand={toggleExpand}
                onSelectCategory={onSelectCategory}
              />
            ))}
          </ul>
        </fieldset>
      )}

      {brands.length > 0 && (
        <fieldset className="space-y-1.5 border-t border-line pt-3">
          <legend className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Brands
          </legend>
          <div className="space-y-0.5">
            <button
              type="button"
              aria-pressed={selectedBrand === ''}
              onClick={() => onSelectBrand('')}
              className={optionBtnClass(selectedBrand === '')}
            >
              <span>All brands</span>
              {selectedBrand === '' && <span aria-hidden="true">✓</span>}
            </button>
            {brands.map((b) => {
              const active = selectedBrand === b.slug;
              return (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectBrand(active ? '' : b.slug)}
                  className={optionBtnClass(active)}
                >
                  <span className="truncate">{b.name}</span>
                  {active && <span aria-hidden="true">✓</span>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {onToggleSpec && (
        <CatalogueFilterFacets
          facets={facets}
          selectedSpecs={selectedSpecs}
          onToggleSpec={onToggleSpec}
        />
      )}
    </div>
  );
}
