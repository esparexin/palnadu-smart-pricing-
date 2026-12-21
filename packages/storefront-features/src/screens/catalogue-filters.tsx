'use client';

import {
  encodeSpecFilters,
  parseSpecFilters,
  parseStorefrontCatalogueRouteState,
  type PublicProductDto,
  type PublicProductSort,
  type SpecFilterMap,
  type StorefrontCatalogueRouteState,
} from '@palnadu/contracts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigationDrafts } from '../context/navigation';
import { STOREFRONT_URL_CHANGE_EVENT, useStorefrontSearch } from '../context/search-context';
import type { InitialCatalogue } from './catalogue-query';

export function useFilterViewportMode(): 'mobile' | 'tablet' | 'desktop' {
  const [mode, setMode] = useState<'mobile' | 'tablet' | 'desktop'>('mobile');
  useEffect(() => {
    const mqDesktop = window.matchMedia('(min-width: 1024px)');
    const mqTablet = window.matchMedia('(min-width: 768px)');
    const sync = () =>
      setMode(mqDesktop.matches ? 'desktop' : mqTablet.matches ? 'tablet' : 'mobile');
    sync();
    mqDesktop.addEventListener('change', sync);
    mqTablet.addEventListener('change', sync);
    return () => {
      mqDesktop.removeEventListener('change', sync);
      mqTablet.removeEventListener('change', sync);
    };
  }, []);
  return mode;
}

export function useRestoreScroll(scroll: { current: number | undefined }, ready: boolean) {
  useEffect(() => {
    if (!ready || scroll.current === undefined) return;
    const frame = requestAnimationFrame(() => {
      window.scrollTo(0, scroll.current ?? 0);
      scroll.current = undefined;
    });
    return () => cancelAnimationFrame(frame);
  }, [ready, scroll]);
}

export function pageBrands(products: PublicProductDto[]) {
  const bySlug = new Map<string, NonNullable<PublicProductDto['brand']>>();
  for (const { brand } of products) if (brand) bySlug.set(brand.slug, brand);
  return [...bySlug.values()];
}

function buildTargetUrl(state: {
  viewAll: boolean;
  q: string;
  category: string;
  brand: string;
  specs: string;
  sort?: PublicProductSort;
  page: number;
}): string {
  const url = new URL(window.location.href);
  const setOrDel = (k: string, v: string | undefined) => {
    if (v) url.searchParams.set(k, v);
    else url.searchParams.delete(k);
  };
  setOrDel('view', state.viewAll ? 'all' : undefined);
  setOrDel('q', state.q || undefined);
  setOrDel('category', state.category || undefined);
  url.searchParams.delete('categorySlug');
  setOrDel('brand', state.brand || undefined);
  setOrDel('specs', state.specs || undefined);
  setOrDel('sort', state.sort && state.sort !== 'name_asc' ? state.sort : undefined);
  setOrDel('page', state.page > 1 ? String(state.page) : undefined);
  return `${url.pathname}${url.search}${url.hash}`;
}

function readSeededState(
  previous: ReturnType<typeof useNavigationDrafts>['catalogue'] | undefined,
  initialRouteState?: StorefrontCatalogueRouteState,
) {
  if (previous) {
    return {
      viewAll: previous.viewAll,
      category: previous.category,
      brand: previous.brand,
      specs: parseSpecFilters(previous.specs),
      sort: previous.sort,
      page: previous.page,
      scroll: previous.scroll,
    };
  }
  return {
    viewAll: initialRouteState?.viewAll ?? false,
    category: initialRouteState?.category ?? '',
    brand: initialRouteState?.brand ?? '',
    specs: parseSpecFilters(initialRouteState?.specs),
    sort: initialRouteState?.sort,
    page: initialRouteState?.page ?? 1,
    scroll: undefined,
  };
}

function replaceUrlState(state: Parameters<typeof buildTargetUrl>[0]) {
  if (typeof window === 'undefined') return;
  const target = buildTargetUrl(state);
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (target === current) return;
  window.history.replaceState(window.history.state, '', target);
  window.dispatchEvent(new Event(STOREFRONT_URL_CHANGE_EVENT));
}

export function useCatalogueFilters(
  initial?: InitialCatalogue,
  initialRouteState?: StorefrontCatalogueRouteState,
) {
  const drafts = useNavigationDrafts();
  const { search, query, clearSearch, setBusy } = useStorefrontSearch();
  const [seeded] = useState(() => {
    const prev =
      typeof window !== 'undefined' && drafts.catalogue?.url === location.href
        ? drafts.catalogue
        : undefined;
    return readSeededState(prev, initialRouteState);
  });

  const [viewAll, setViewAll] = useState(seeded.viewAll);
  const [selectedCategory, setSelectedCategory] = useState(seeded.category);
  const [selectedBrand, setSelectedBrand] = useState(seeded.brand);
  const [selectedSpecs, setSelectedSpecs] = useState<SpecFilterMap>(seeded.specs);
  const [sort, setSort] = useState<PublicProductSort | undefined>(seeded.sort);
  const [page, setPage] = useState(seeded.page);
  const [didMount, setDidMount] = useState(false);
  const scroll = useRef(seeded.scroll);
  const prevQueryRef = useRef(query);

  useEffect(() => {
    setDidMount(true);
  }, []);

  // Preserve SSR deep-link ?q=... during initial hydration before parent SearchProvider syncs.
  const activeQuery = didMount ? query : query || initialRouteState?.q || '';
  const encodedSpecs = useMemo(() => encodeSpecFilters(selectedSpecs) ?? '', [selectedSpecs]);
  const isListing = Boolean(
    viewAll || activeQuery || selectedCategory || selectedBrand || encodedSpecs || sort,
  );

  const applyRouteState = useCallback((parsed: StorefrontCatalogueRouteState) => {
    setViewAll(parsed.viewAll);
    setSelectedCategory(parsed.category);
    setSelectedBrand(parsed.brand);
    setSelectedSpecs(parseSpecFilters(parsed.specs));
    setSort(parsed.sort);
    setPage(parsed.page);
  }, []);

  useEffect(() => {
    if (!initialRouteState) return;
    applyRouteState(initialRouteState);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(STOREFRONT_URL_CHANGE_EVENT));
  }, [initialRouteState, applyRouteState]);

  useEffect(() => {
    const onPop = () =>
      applyRouteState(parseStorefrontCatalogueRouteState(new URLSearchParams(location.search)));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [applyRouteState]);

  useEffect(() => {
    replaceUrlState({
      viewAll,
      q: activeQuery,
      category: selectedCategory,
      brand: selectedBrand,
      specs: encodedSpecs,
      sort,
      page,
    });
  }, [viewAll, activeQuery, selectedCategory, selectedBrand, encodedSpecs, sort, page]);

  useEffect(() => {
    if (prevQueryRef.current === query) return;
    prevQueryRef.current = query;
    setPage(1);
  }, [query]);

  useEffect(() => {
    const entry = {
      url: location.href,
      viewAll,
      sort,
      search,
      category: selectedCategory,
      brand: selectedBrand,
      specs: encodedSpecs,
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
  }, [drafts, viewAll, sort, search, selectedCategory, selectedBrand, encodedSpecs, page]);

  return {
    isListing,
    viewAll,
    setViewAll,
    sort: sort ?? 'name_asc',
    setSort,
    search,
    query: activeQuery,
    clearSearch,
    setBusy,
    selectedCategory,
    setSelectedCategory,
    selectedBrand,
    setSelectedBrand,
    selectedSpecs,
    setSelectedSpecs,
    encodedSpecs,
    page,
    setPage,
    scroll,
    initialHasData: Boolean(initial),
  };
}
