'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { parseStorefrontCatalogueRouteState } from '@palnadu/contracts';
import { useShop } from './shop-context';
import { isStorefrontNavActive } from '../components/storefront/storefront-nav';

export const STOREFRONT_URL_CHANGE_EVENT = 'sq-storefront-url-change';

export interface StorefrontSearchContextValue {
  search: string;
  query: string;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  setSearch: (value: string) => void;
  submitSearch: (explicitValue?: string) => void;
  clearSearch: () => void;
}

const DEFAULT_SEARCH_VALUE: StorefrontSearchContextValue = {
  search: '',
  query: '',
  busy: false,
  setBusy: () => undefined,
  setSearch: () => undefined,
  submitSearch: () => undefined,
  clearSearch: () => undefined,
};

const StorefrontSearchContext = createContext<StorefrontSearchContextValue>(DEFAULT_SEARCH_VALUE);

function syncCatalogueUrlQuery(nextQuery: string, push: boolean): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  const currentQ = url.searchParams.get('q') ?? '';
  if (currentQ === nextQuery) return;
  if (nextQuery) url.searchParams.set('q', nextQuery);
  else url.searchParams.delete('q');
  const target = `${url.pathname}${url.search}${url.hash}`;
  if (push) window.history.pushState(window.history.state, '', target);
  else window.history.replaceState(window.history.state, '', target);
  window.dispatchEvent(new Event(STOREFRONT_URL_CHANGE_EVENT));
}

/**
 * Single centralized storefront search state shared across Discovery Home Search,
 * Contextual Listing Toolbar Search, and full-screen Mobile Search Overlay.
 */
export function StorefrontSearchProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || '';
  const router = useRouter();
  const { href } = useShop();
  const homePath = href('/');
  const isHome = isStorefrontNavActive(pathname, homePath, true);

  const [search, setSearchState] = useState('');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const lastIsHomeRef = useRef(isHome);

  useEffect(() => {
    lastIsHomeRef.current = isHome;
  }, [isHome]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromUrl = () => {
      const next = parseStorefrontCatalogueRouteState(
        new URLSearchParams(window.location.search),
      ).q;
      setSearchState(next);
      setQuery(next);
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    window.addEventListener(STOREFRONT_URL_CHANGE_EVENT, syncFromUrl);
    return () => {
      window.removeEventListener('popstate', syncFromUrl);
      window.removeEventListener(STOREFRONT_URL_CHANGE_EVENT, syncFromUrl);
    };
  }, [pathname]);

  useEffect(() => {
    if (!isHome) return;
    const currentIsListing = parseStorefrontCatalogueRouteState(
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null,
    ).isListing;
    const trimmed = search.trim();
    if (trimmed === query) return;
    // Live-debounce on listing screen only; Discovery Home navigates explicitly on submit/suggestion.
    if (!currentIsListing) return;
    const timer = window.setTimeout(
      () => {
        setQuery(trimmed);
        syncCatalogueUrlQuery(trimmed, false);
      },
      trimmed ? 160 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [isHome, search, query]);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
  }, []);

  const submitSearch = useCallback(
    (explicitValue?: string) => {
      const raw = explicitValue !== undefined ? explicitValue : search;
      const trimmed = raw.trim();
      setSearchState(trimmed);
      if (lastIsHomeRef.current) {
        setQuery(trimmed);
        syncCatalogueUrlQuery(trimmed, Boolean(trimmed));
        return;
      }
      router.push(href(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : '/'));
    },
    [href, router, search],
  );

  const clearSearch = useCallback(() => {
    setSearchState('');
    if (lastIsHomeRef.current) {
      setQuery('');
      syncCatalogueUrlQuery('', false);
    }
  }, []);

  return (
    <StorefrontSearchContext.Provider
      value={{ search, query, busy, setBusy, setSearch, submitSearch, clearSearch }}
    >
      {children}
    </StorefrontSearchContext.Provider>
  );
}

export function useStorefrontSearch(): StorefrontSearchContextValue {
  return useContext(StorefrontSearchContext);
}
