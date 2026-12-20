'use client';

import type { PublicProductDto } from '@palnadu/contracts';
import { useEffect, useRef, useState } from 'react';
import { useNavigationDrafts } from '../context/navigation';
import type { InitialCatalogue } from './catalogue-query';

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

export function useCatalogueFilters(initial?: InitialCatalogue) {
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
