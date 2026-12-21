'use client';

import React, { useState } from 'react';
import { useStorefrontSearch } from '../../context/search-context';
import { useFilterViewportMode } from '../../screens/catalogue-filters';
import type { useCatalogue } from '../../screens/use-catalogue';
import { ProductGridContent } from '../../screens/product-grid';
import { CatalogueDiscoveryToolbar } from './catalogue-discovery-toolbar';
import { CatalogueFilterDialog } from './catalogue-filter-dialog';
import { CatalogueFilterSidebar } from './catalogue-filter-sidebar';
import { CatalogueListingBreadcrumb, computeListingMeta } from './catalogue-listing-header';
import { ActiveFiltersBar } from './product-filters';

/** Reusable contextual catalogue listing surface with adaptive filters, backend sorting, and chips. */
export function StorefrontCatalogueListing({
  catalogue,
}: {
  catalogue: ReturnType<typeof useCatalogue>;
}) {
  const { query, clearSearch } = useStorefrontSearch();
  const mode = useFilterViewportMode();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const { loading, categories, availableBrands, facets, sort } = catalogue;
  const {
    hasFilters: hasFiltersAvailable,
    activeFilterCount,
    heading,
  } = computeListingMeta(catalogue, query);
  const showDesktopSidebar = hasFiltersAvailable && sidebarOpen;

  return (
    <div className="space-y-3">
      <CatalogueListingBreadcrumb heading={heading} />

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
          selectedCategory={catalogue.selectedCategory}
          selectedBrand={catalogue.selectedBrand}
          selectedSpecs={catalogue.selectedSpecs}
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
            selectedCategory={catalogue.selectedCategory}
            selectedBrand={catalogue.selectedBrand}
            selectedSpecs={catalogue.selectedSpecs}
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
          selectedCategory={catalogue.selectedCategory}
          selectedBrand={catalogue.selectedBrand}
          selectedSpecs={catalogue.selectedSpecs}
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
