'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { BrandResponse, PublicProductDto } from '@palnadu/contracts';
import { useStorefront } from '../provider';
import { useNavigationDrafts } from '../context/navigation';
import { pageSize, type InitialCatalogue } from './catalogue-query';

function useFilters(initial?: InitialCatalogue) {
  const drafts = useNavigationDrafts();
  const [previous] = useState(() =>
    typeof window !== 'undefined' && drafts.catalogue?.url === location.href
      ? drafts.catalogue
      : undefined,
  );
  const [search, setSearch] = useState(previous?.search ?? '');
  const [query, setQuery] = useState(search.trim());
  const [selectedCategory, setSelectedCategory] = useState(
    previous?.category ?? (initial?.categories.length === 1 ? initial.categories[0].slug : ''),
  );
  const [selectedBrand, setSelectedBrand] = useState(previous?.brand ?? '');
  const [page, setPage] = useState(previous?.page ?? 1);
  const scroll = useRef(previous?.scroll);
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!previous) {
      const value = params.get('q') || '';
      setSearch(value);
      setQuery(value.trim());
      const category = params.get('category') || params.get('categorySlug');
      if (category) setSelectedCategory(category);
    }
    if (params.get('focus') === 'search') document.getElementById('catalogue-search')?.focus();
  }, [previous]);
  useEffect(() => {
    if (search.trim() === query) return;
    const timer = setTimeout(() => setQuery(search.trim()), search.trim() ? 120 : 0);
    return () => clearTimeout(timer);
  }, [search, query]);
  useEffect(() => {
    const entry = {
      url: location.href,
      search,
      category: selectedCategory,
      brand: selectedBrand,
      page,
      scroll: scroll.current ?? window.scrollY,
    };
    drafts.catalogue = entry;
    const save = () => {
      if (location.href === entry.url && scroll.current === undefined)
        entry.scroll = window.scrollY;
    };
    window.addEventListener('scroll', save, { passive: true });
    return () => window.removeEventListener('scroll', save);
  }, [drafts, search, selectedCategory, selectedBrand, page]);
  return {
    search,
    setSearch,
    query,
    setQuery,
    selectedCategory,
    setSelectedCategory,
    selectedBrand,
    setSelectedBrand,
    page,
    setPage,
    scroll,
  };
}

function useOptions(
  initial: InitialCatalogue | undefined,
  select: ReturnType<typeof useFilters>['setSelectedCategory'],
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
  filters: ReturnType<typeof useFilters>,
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
  useEffect(() => {
    if (loading || pending || scroll.current === undefined) return;
    const frame = requestAnimationFrame(() => {
      window.scrollTo(0, scroll.current ?? 0);
      scroll.current = undefined;
    });
    return () => cancelAnimationFrame(frame);
  }, [loading, pending, scroll, data]);
  return {
    products: data?.items ?? [],
    total: data?.total ?? 0,
    loading: loading || pending,
    error,
    fetchProducts: () => setRetry((n) => n + 1),
  };
}

function pageBrands(products: PublicProductDto[]) {
  const bySlug = new Map<string, NonNullable<PublicProductDto['brand']>>();
  for (const { brand } of products) if (brand) bySlug.set(brand.slug, brand);
  return [...bySlug.values()];
}

export function useCatalogue(initial?: InitialCatalogue) {
  const filters = useFilters(initial);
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
