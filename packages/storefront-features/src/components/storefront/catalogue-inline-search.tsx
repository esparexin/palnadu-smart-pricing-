'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useShop } from '../../context/shop-context';
import { useStorefrontSearch } from '../../context/search-context';
import { useProductSearch } from '../../hooks/use-product-search';
import { CatalogueSearchSuggestions } from './catalogue-search-suggestions';

/**
 * Inline desktop/tablet catalogue search combobox with compact anchored suggestions.
 * Shares centralized search & debounced query state while avoiding blocking modals or dimming.
 */
export function CatalogueInlineSearch({ className }: { className?: string }) {
  const { href } = useShop();
  const router = useRouter();
  const { search, setSearch, submitSearch, clearSearch } = useStorefrontSearch();

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const listboxId = useId();

  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const { trimmed, items, total, loading, error, retry } = useProductSearch({
    active: focused,
    query: search,
    limit: 6,
  });

  const showDropdown = focused && trimmed.length > 0;
  const closeDropdown = () => {
    setFocused(false);
    setActiveIndex(-1);
  };

  useEffect(() => {
    setActiveIndex(-1);
  }, [trimmed]);

  useEffect(() => {
    if (!focused) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) closeDropdown();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [focused]);

  const activeOptionId =
    showDropdown && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined;

  return (
    <div ref={rootRef} className={`relative ${className ?? 'w-full'}`}>
      <search>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (showDropdown && activeIndex >= 0 && items[activeIndex]) {
              const target = items[activeIndex];
              closeDropdown();
              router.push(href(`/products/${target.slug}`));
              return;
            }
            submitSearch(search);
            closeDropdown();
          }}
          className="relative flex items-center"
        >
          <label htmlFor={inputId} className="sr-only">
            Search products, brands, and models
          </label>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="pointer-events-none absolute left-3 h-4 w-4 text-ink-muted"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="m15 15 6 6" />
          </svg>
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-controls={showDropdown ? listboxId : undefined}
            aria-activedescendant={activeOptionId}
            enterKeyHint="search"
            autoComplete="off"
            value={search}
            onFocus={() => setFocused(true)}
            onChange={(e) => {
              setSearch(e.target.value);
              setFocused(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') return closeDropdown();
              if (!showDropdown || items.length === 0) return;
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) => (prev + 1) % items.length);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
              }
            }}
            placeholder="Search products, brands, models..."
            className="sq-search-input min-h-[44px] w-full rounded-lg border border-line bg-surface-card pl-9 pr-10 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[42px]"
          />
          {search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                clearSearch();
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
              className="absolute inset-y-0 right-0 inline-flex min-w-[40px] items-center justify-center text-lg text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
            >
              &times;
            </button>
          )}
        </form>
      </search>

      {showDropdown && (
        <CatalogueSearchSuggestions
          listboxId={listboxId}
          query={trimmed}
          loading={loading}
          error={error}
          items={items}
          total={total}
          activeIndex={activeIndex}
          onSelectProduct={closeDropdown}
          onViewAll={() => {
            submitSearch(search);
            closeDropdown();
          }}
          onRetry={retry}
        />
      )}
    </div>
  );
}
