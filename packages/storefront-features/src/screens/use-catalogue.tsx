'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { BrandResponse } from '@palnadu/contracts';
import { useStorefront } from '../provider';
import { pageBrands, useCatalogueFilters, useRestoreScroll } from './catalogue-filters';
import { pageSize, type InitialCatalogue } from './catalogue-query';

function useOptions(
  initial: InitialCatalogue | undefined,
  select: ReturnType<typeof useCatalogueFilters>['setSelectedCategory'],
) {
  const storefront = useStorefront();
  const [categories, setCategories] = useState(initial?.categories);
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  useEffect(() => {
    let active = true;
    void storefront
      .listBrands()
      .then((data) => {
        if (active) setBrands(data);
      })
      .catch(() => {
        /* Use brands on the visible page. */
      });
    if (initial) {
      storefront.seedCatalogue(initial.categories, initial.data, {
        limit: pageSize,
        offset: 0,
        categorySlug: initial.categories.length === 1 ? initial.categories[0].slug : undefined,
      });
    } else {
      void storefront
        .listCategories()
        .catch(() => [])
        .then((data) => {
          if (!active) return;
          setCategories(data);
          if (data.length === 1) select((current) => current || data[0].slug);
        });
    }
    return () => {
      active = false;
    };
  }, [storefront, initial, select]);
  return { categories, brands };
}

function useResults(
  filters: ReturnType<typeof useCatalogueFilters>,
  initial: InitialCatalogue | undefined,
  ready: boolean,
) {
  const storefront = useStorefront();
  const { query, search, selectedCategory, selectedBrand, page, scroll } = filters;
  const [data, setData] = useState(initial?.data);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const pending = query !== search.trim();
  const seeded = useRef(
    Boolean(
      initial &&
      !query &&
      !selectedBrand &&
      page === 1 &&
      selectedCategory === (initial.categories.length === 1 ? initial.categories[0].slug : ''),
    ),
  );
  const [loading, setLoading] = useState(!seeded.current);
  useEffect(() => {
    if (!ready || pending) return;
    if (seeded.current) {
      seeded.current = false;
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    void storefront
      .listProducts({
        limit: pageSize,
        offset: (page - 1) * pageSize,
        q: query || undefined,
        categorySlug: selectedCategory || undefined,
        brandSlug: selectedBrand || undefined,
      })
      .then((result) => {
        if (active) {
          setData(result);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load products');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [storefront, ready, pending, query, selectedCategory, selectedBrand, page, retry]);
  useRestoreScroll(scroll, !(loading || pending));
  return {
    products: data?.items ?? [],
    total: data?.total ?? 0,
    loading: loading || pending,
    error,
    fetchProducts: () => setRetry((n) => n + 1),
  };
}

export function useCatalogue(initial?: InitialCatalogue) {
  const filters = useCatalogueFilters(initial);
  const { categories, brands } = useOptions(initial, filters.setSelectedCategory);
  const results = useResults(filters, initial, Boolean(categories));
  const availableBrands = useMemo(
    () => (brands.length ? brands : pageBrands(results.products)),
    [brands, results.products],
  );
  const { setPage, setSearch, setQuery } = filters;
  return {
    ...filters,
    ...results,
    categories: categories ?? [],
    availableBrands,
    totalPages: Math.ceil(results.total / pageSize),
    setSearch(value: string) {
      setSearch(value);
      setPage(1);
      if (!value.trim()) setQuery('');
    },
    submitSearch() {
      setPage(1);
      setQuery(filters.search.trim());
      if (results.error) results.fetchProducts();
    },
    handleResetFilters() {
      setSearch('');
      setQuery('');
      if (categories && categories.length > 1) filters.setSelectedCategory('');
      filters.setSelectedBrand('');
      setPage(1);
    },
  };
}
