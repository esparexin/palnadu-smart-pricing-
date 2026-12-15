'use client';

import React from 'react';
import Link from 'next/link';
import type { InitialCatalogue } from './catalogue-query';
import { useCatalogue } from './use-catalogue';
import { useBasket } from '../context/basket-context';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';
import { CategoryIcon } from '../components/storefront/category-icon';
import { CategorySelector, BrandSelector, ActiveFilters } from './catalogue-filters';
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
  const {
    products,
    total,
    categories,
    loading,
    error,
    search,
    setSearch,
    submitSearch,
    selectedCategory,
    setSelectedCategory,
    selectedBrand,
    setSelectedBrand,
    page,
    setPage,
    isMobileSearchOpen,
    setIsMobileSearchOpen,
    fetchProducts,
    availableBrands,
    handleResetFilters,
    totalPages,
    singleCategoryMode,
    activeCategory,
    activeBrandName,
  } = useCatalogue(initial);
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <StorefrontHeader />

      <CatalogueSearch
        search={search}
        setSearch={setSearch}
        submitSearch={submitSearch}
        isMobileSearchOpen={isMobileSearchOpen}
        setIsMobileSearchOpen={setIsMobileSearchOpen}
        setPage={setPage}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 space-y-6">
        {/* Quote Basket Summary Card / CTA */}
        {!singleCategoryMode && <h1 className="sr-only">Commercial equipment catalogue</h1>}
        {isMounted && itemCount > 0 && (
          <section
            aria-label="Quote Basket CTA"
            className="rounded-xl border border-blue-200 bg-blue-50/80 p-4 shadow-sm"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-600 font-bold text-white text-sm">
                  {itemCount}
                </span>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Quote Basket &bull; {itemCount} {itemCount === 1 ? 'product' : 'products'}{' '}
                    selected
                  </h2>
                  <p className="text-xs text-slate-600">
                    Ready to request custom pricing? Review your items and submit a quote enquiry.
                  </p>
                </div>
              </div>
              <Link
                href="/basket"
                className="inline-flex min-h-[44px] w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <span>Review &amp; Request Quote</span>
                <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </section>
        )}

        {/* Floating Quote Basket CTA for Mobile View */}
        {isMounted && (
          <div className="fixed bottom-5 right-4 z-40 md:hidden">
            <Link
              href="/basket"
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-xl hover:bg-blue-700 active:scale-95 transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              aria-label="Quote Basket"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.75}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                />
              </svg>
              <span>Quote Basket</span>
              {itemCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-white px-1.5 text-xs font-black text-blue-700">
                  {itemCount}
                </span>
              )}
            </Link>
          </div>
        )}
        <CategorySelector
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={(slug) => {
            setSelectedCategory((prev) => (prev === slug ? '' : slug));
            setSelectedBrand('');
            setPage(1);
          }}
          onClearCategory={() => {
            setSelectedCategory('');
            setSelectedBrand('');
            setPage(1);
          }}
        />

        {singleCategoryMode && categories[0] && (
          <div className="border-b border-slate-200 pb-3">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl flex items-center gap-2">
              <CategoryIcon
                name={categories[0].name}
                slug={categories[0].slug}
                className="h-6 w-6 text-blue-600"
              />
              {categories[0].name}
            </h1>
          </div>
        )}

        <BrandSelector
          brands={availableBrands}
          selectedBrand={selectedBrand}
          onSelectBrand={(slug) => {
            setSelectedBrand((prev) => (prev === slug ? '' : slug));
            setPage(1);
          }}
        />

        <ActiveFilters
          search={search}
          selectedBrand={selectedBrand}
          selectedCategory={selectedCategory}
          singleCategoryMode={Boolean(singleCategoryMode)}
          categoryName={activeCategory?.name}
          brandName={activeBrandName}
          onClearSearch={() => {
            setSearch('');
            setPage(1);
          }}
          onClearCategory={() => {
            setSelectedCategory('');
            setPage(1);
          }}
          onClearBrand={() => {
            setSelectedBrand('');
            setPage(1);
          }}
          onResetAll={handleResetFilters}
        />

        <section aria-label="Product Catalogue Results" className="pt-2">
          <ProductGridContent
            loading={loading}
            error={error}
            products={products}
            total={total}
            page={page}
            totalPages={totalPages}
            onPageChange={(newPage) => setPage(newPage)}
            onRetry={fetchProducts}
            onResetFilters={handleResetFilters}
          />
        </section>
      </main>

      <StorefrontFooter address={address} />
    </div>
  );
}
