'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  toggleSpecFilterValue,
  type PublicAttributeFacet,
  type PublicProductSort,
  type StorefrontCatalogueRouteState,
} from '@palnadu/contracts';
import { useStorefront } from '../provider';
import { pageBrands, useCatalogueFilters, useRestoreScroll } from './catalogue-filters';
import { useCatalogueOptions } from './use-catalogue-options';
import { pageSize, type InitialCatalogue } from './catalogue-query';

export function useCatalogue(
  initial?: InitialCatalogue,
  initialRouteState?: StorefrontCatalogueRouteState,
) {
  const storefront = useStorefront();
  const filters = useCatalogueFilters(initial, initialRouteState);
  const {
    isListing,
    query,
    search,
    selectedCategory,
    selectedBrand,
    encodedSpecs,
    sort,
    page,
    scroll,
  } = filters;
  const { categories, brands } = useCatalogueOptions(initial);
  const [data, setData] = useState(initial?.data);
  const [facets, setFacets] = useState<PublicAttributeFacet[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const pending = isListing && query !== search.trim();
  const ready = Boolean(categories);
  const seeded = useRef(Boolean(initial && !isListing));
  const [loading, setLoading] = useState(Boolean(isListing && !seeded.current));

  useEffect(() => {
    if (!ready || !isListing || pending) return;
    if (seeded.current) seeded.current = false;
    let active = true;
    const facetParams = {
      q: query || undefined,
      categorySlug: selectedCategory || undefined,
      brandSlug: selectedBrand || undefined,
      specs: encodedSpecs || undefined,
    };
    void storefront.listFacets(facetParams).then(
      (res) => active && setFacets(res.attributes),
      () => active && setFacets([]),
    );
    setLoading(true);
    setError(null);
    void storefront
      .listProducts({ limit: pageSize, offset: (page - 1) * pageSize, sort, ...facetParams })
      .then(
        (result) => {
          if (!active) return;
          setData(result);
          setLoading(false);
        },
        (err) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : 'Failed to load products');
          setLoading(false);
        },
      );
    return () => {
      active = false;
    };
  }, [
    storefront,
    ready,
    isListing,
    pending,
    query,
    selectedCategory,
    selectedBrand,
    encodedSpecs,
    sort,
    page,
    retry,
  ]);

  useRestoreScroll(scroll, !(loading || pending));
  const products = useMemo(() => data?.items ?? [], [data]);
  const total = data?.total ?? 0;
  const availableBrands = useMemo(
    () => (brands.length ? brands : pageBrands(products)),
    [brands, products],
  );
  const { setBusy, clearSearch } = filters;

  useEffect(() => {
    setBusy(loading || pending);
    return () => setBusy(false);
  }, [loading, pending, setBusy]);

  return {
    ...filters,
    products,
    total,
    facets,
    loading: loading || pending,
    error,
    categories: categories ?? [],
    availableBrands,
    totalPages: Math.ceil(total / pageSize),
    fetchProducts: () => setRetry((n) => n + 1),
    toggleSpecValue(slug: string, value: string) {
      filters.setSelectedSpecs((prev) => toggleSpecFilterValue(prev, slug, value));
      filters.setPage(1);
    },
    applyCategory(slug: string) {
      filters.setViewAll(true);
      filters.setSelectedCategory(slug);
      filters.setSelectedBrand('');
      filters.setSelectedSpecs({});
      filters.setPage(1);
    },
    applyBrand(slug: string) {
      filters.setViewAll(true);
      filters.setSelectedBrand(slug);
      filters.setPage(1);
    },
    applySort(nextSort: PublicProductSort) {
      filters.setViewAll(true);
      filters.setSort(nextSort);
      filters.setPage(1);
    },
    handleResetFilters() {
      filters.setViewAll(true);
      clearSearch();
      filters.setSelectedCategory('');
      filters.setSelectedBrand('');
      filters.setSelectedSpecs({});
      filters.setPage(1);
    },
  };
}
