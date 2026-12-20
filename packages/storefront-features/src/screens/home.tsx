'use client';

import React from 'react';
import Link from 'next/link';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import type { InitialCatalogue } from './catalogue-query';
import { useCatalogue } from './use-catalogue';
import { useBasket } from '../context/basket-context';
import { useShop } from '../context/shop-context';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { ProductFilters } from '../components/storefront/product-filters';
import { CatalogueSearch } from './catalogue-search';
import { ProductGridContent } from './product-grid';

export default function StorefrontHomePage({
  initial,
  address,
}: {
  initial?: InitialCatalogue;
  address?: string;
}) {
  const { itemCount, isMounted } = useBasket();
  const { href } = useShop();
  const catalogue = useCatalogue(initial);
  const {
    search,
    setSearch,
    submitSearch,
    loading,
    selectedCategory,
    selectedBrand,
    setSelectedBrand,
    setPage,
  } = catalogue;

  const hasBottomBar = isMounted && itemCount > 0;

  return (
    <div
      className={`storefront flex min-h-screen flex-col bg-surface ${hasBottomBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0' : ''}`}
    >
      <StorefrontHeader catalogue />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 space-y-4 px-3 py-3 sm:px-6 sm:py-5 lg:px-8"
      >
        <h1 className="sr-only">Product catalogue</h1>
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <CatalogueSearch
            search={search}
            setSearch={setSearch}
            submitSearch={submitSearch}
            busy={loading}
          />
          <ProductFilters
            categories={catalogue.categories}
            brands={catalogue.availableBrands}
            selectedCategory={selectedCategory}
            selectedBrand={selectedBrand}
            onCategoryChange={(slug) => {
              catalogue.setSelectedCategory(slug);
              setSelectedBrand('');
              setPage(1);
            }}
            onBrandChange={(slug) => {
              setSelectedBrand(slug);
              setPage(1);
            }}
            onReset={catalogue.handleResetFilters}
          />
        </div>
        <section
          id="catalogue-results"
          aria-label="Products"
          aria-busy={loading}
          className="scroll-mt-24"
        >
          <ProductGridContent
            loading={loading}
            error={catalogue.error}
            products={catalogue.products}
            total={catalogue.total}
            page={catalogue.page}
            totalPages={catalogue.totalPages}
            onPageChange={(page) => {
              setPage(page);
              document.getElementById('catalogue-results')?.scrollIntoView();
            }}
            onRetry={catalogue.fetchProducts}
            onResetFilters={catalogue.handleResetFilters}
          />
        </section>
      </main>

      <StorefrontFooter address={address} />

      <MobileActionBar ariaLabel="Quote Cart shortcut" visible={isMounted && itemCount > 0}>
        <Link
          href={href('/basket')}
          className="flex min-h-[44px] items-center justify-center rounded-lg bg-accent px-3 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          Review Quote Cart ({itemCount})
        </Link>
      </MobileActionBar>
    </div>
  );
}
