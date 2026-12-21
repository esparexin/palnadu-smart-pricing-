'use client';

import React from 'react';
import Link from 'next/link';
import { useShop } from '../../context/shop-context';
import type { useCatalogue } from '../../screens/use-catalogue';

export function computeListingMeta(catalogue: ReturnType<typeof useCatalogue>, query: string) {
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

export function CatalogueListingBreadcrumb({ heading }: { heading: string }) {
  const { href } = useShop();
  return (
    <div className="flex min-w-0 items-center gap-2 text-xs text-ink-muted">
      <Link href={href('/')} className="font-medium hover:text-accent hover:underline">
        Home
      </Link>
      <span aria-hidden="true">/</span>
      <h1 className="truncate text-base font-bold tracking-tight text-ink sm:text-xl">{heading}</h1>
    </div>
  );
}
