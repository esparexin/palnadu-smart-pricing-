'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useShop } from '../../context/shop-context';
import { useStorefrontSearch } from '../../context/search-context';
import { useFilterViewportMode } from '../../screens/catalogue-filters';
import type { useCatalogue } from '../../screens/use-catalogue';
import { ProductGridContent } from '../../screens/product-grid';
import { CatalogueDiscoveryToolbar } from './catalogue-discovery-toolbar';
import { CatalogueFilterDialog } from './catalogue-filter-dialog';
import { CatalogueFilterSidebar } from './catalogue-filter-sidebar';
import { ActiveFiltersBar } from './product-filters';

function computeListingMeta(catalogue: ReturnType<typeof useCatalogue>, query: string) {
  const { categories, availableBrands, facets, selectedCategory, selectedBrand, selectedSpecs } =
    catalogue;
  const specCount = Object.values(selectedSpecs).reduce((acc, arr) => acc + arr.length, 0);
  const hasFilters = categories.length > 1 || availableBrands.length > 0 || facets.length > 0;
  const activeFilterCount =
    (categories.length > 1 && selectedCategory ? 1 : 0) + (selectedBrand ? 1 : 0) + specCount;
  const catLabel = selectedCategory
    ? categories.find((c) => c.slug === selectedCategory)?.name
    : undefined;
  const brandLabel = selectedBrand
    ? availableBrands.find((b) => b.slug === selectedBrand)?.name
    : undefined;
  const heading =
    catLabel ||
    (brandLabel ? `${brandLabel} Products` : query ? `Results for "${query}"` : 'All Products');
  return { hasFilters, activeFilterCount, heading };
}

/** Reusable contextual catalogue listing surface with adaptive filters, backend sorting, and chips. */
export function StorefrontCatalogueListing({
  catalogue,
}: {
  catalogue: ReturnType<typeof useCatalogue>;
}) {
  const { href } = useShop();
  const { query, clearSearch } = useStorefrontSearch();
  const mode = useFilterViewportMode();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const {
    loading,
    categories,
    availableBrands,
    facets,
    selectedCategory,
    selectedBrand,
    selectedSpecs,
    sort,
  } = catalogue;
  const {
    hasFilters: hasFiltersAvailable,
    activeFilterCount,
    heading,
  } = computeListingMeta(catalogue, query);
  const showDesktopSidebar = hasFiltersAvailable && sidebarOpen;

  return (
    <div className="space-y-3">
      <div className="flex min-w-0 items-center gap-2 text-xs text-ink-muted">
        <Link href={href('/')} className="font-medium hover:text-accent hover:underline">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <h1 className="truncate text-base font-bold tracking-tight text-ink sm:text-xl">
          {heading}
        </h1>
      </div>

      <div
        className={
          showDesktopSidebar
            ? 'lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start lg:gap-6'
            : ''
        }
      >
        <CatalogueFilterSidebar
          open={showDesktopSidebar}
          categories={categories}
          brands={availableBrands}
          facets={facets}
          selectedCategory={selectedCategory}
          selectedBrand={selectedBrand}
          selectedSpecs={selectedSpecs}
          onSelectCategory={catalogue.applyCategory}
          onSelectBrand={catalogue.applyBrand}
          onToggleSpec={catalogue.toggleSpecValue}
          onClearAll={catalogue.handleResetFilters}
          onCollapse={() => setSidebarOpen(false)}
        />

        <section
          id="catalogue-results"
          aria-label="Products"
          aria-busy={loading}
          className="min-w-0 scroll-mt-28 space-y-3"
        >
          <CatalogueDiscoveryToolbar
            mode={mode}
            hasFiltersAvailable={hasFiltersAvailable}
            sidebarOpen={sidebarOpen}
            sheetOpen={sheetOpen}
            activeFilterCount={activeFilterCount}
            sort={sort}
            shownCount={catalogue.products.length}
            totalCount={catalogue.total}
            page={catalogue.page}
            totalPages={catalogue.totalPages}
            loading={loading}
            onSortChange={catalogue.applySort}
            onOpenSheet={() => setSheetOpen(true)}
            onShowSidebar={() => setSidebarOpen(true)}
          />

          <ActiveFiltersBar
            categories={categories}
            brands={availableBrands}
            facets={facets}
            selectedCategory={selectedCategory}
            selectedBrand={selectedBrand}
            selectedSpecs={selectedSpecs}
            query={query}
            onClearCategory={() => catalogue.applyCategory('')}
            onClearBrand={() => catalogue.applyBrand('')}
            onClearSpec={(slug, value) => {
              catalogue.setViewAll(true);
              catalogue.toggleSpecValue(slug, value);
            }}
            onClearQuery={() => {
              catalogue.setViewAll(true);
              clearSearch();
            }}
            onClearAll={catalogue.handleResetFilters}
          />

          <ProductGridContent
            loading={loading}
            error={catalogue.error}
            products={catalogue.products}
            total={catalogue.total}
            page={catalogue.page}
            totalPages={catalogue.totalPages}
            sidebarOpen={showDesktopSidebar}
            onPageChange={(nextPage) => {
              catalogue.setPage(nextPage);
              document.getElementById('catalogue-results')?.scrollIntoView();
            }}
            onRetry={catalogue.fetchProducts}
            onResetFilters={catalogue.handleResetFilters}
          />
        </section>
      </div>

      {hasFiltersAvailable && mode !== 'desktop' && (
        <CatalogueFilterDialog
          open={sheetOpen}
          mode={mode}
          categories={categories}
          brands={availableBrands}
          initialFacets={facets}
          selectedCategory={selectedCategory}
          selectedBrand={selectedBrand}
          selectedSpecs={selectedSpecs}
          onApply={({ category, brand, specs }) => {
            catalogue.setViewAll(true);
            catalogue.setSelectedCategory(category);
            catalogue.setSelectedBrand(brand);
            catalogue.setSelectedSpecs(specs);
            catalogue.setPage(1);
          }}
          onClose={() => setSheetOpen(false)}
        />
      )}
    </div>
  );
}
