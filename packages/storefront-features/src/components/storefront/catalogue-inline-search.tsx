'use client';

import React from 'react';
import { CatalogueSearchSuggestions } from './catalogue-search-suggestions';
import { useInlineSearch } from './use-inline-search';

/**
 * Inline desktop/tablet catalogue search combobox with compact anchored suggestions.
 * Shares centralized search & debounced query state while avoiding blocking modals or dimming.
 */
export function CatalogueInlineSearch({ className }: { className?: string }) {
  const s = useInlineSearch();

  return (
    <div ref={s.rootRef} className={`relative ${className ?? 'w-full'}`}>
      <search>
        <form onSubmit={s.handleSubmit} className="relative flex items-center">
          <label htmlFor={s.inputId} className="sr-only">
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
            ref={s.inputRef}
            id={s.inputId}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={s.showDropdown}
            aria-controls={s.showDropdown ? s.listboxId : undefined}
            aria-activedescendant={s.activeOptionId}
            enterKeyHint="search"
            autoComplete="off"
            value={s.search}
            onFocus={() => s.setFocused(true)}
            onChange={(e) => {
              s.setSearch(e.target.value);
              s.setFocused(true);
            }}
            onKeyDown={s.handleKeyDown}
            placeholder="Search products, brands, models..."
            className="sq-search-input min-h-[44px] w-full rounded-lg border border-line bg-surface-card pl-9 pr-10 text-sm text-ink placeholder:text-ink-muted focus-visible:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[42px]"
          />
          {s.search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                s.clearSearch();
                s.setActiveIndex(-1);
                s.inputRef.current?.focus();
              }}
              className="absolute inset-y-0 right-0 inline-flex min-w-[40px] items-center justify-center text-lg text-ink-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
            >
              &times;
            </button>
          )}
        </form>
      </search>

      {s.showDropdown && (
        <CatalogueSearchSuggestions
          listboxId={s.listboxId}
          query={s.trimmed}
          loading={s.loading}
          error={s.error}
          items={s.items}
          total={s.total}
          activeIndex={s.activeIndex}
          onSelectProduct={s.closeDropdown}
          onViewAll={() => {
            s.submitSearch(s.search);
            s.closeDropdown();
          }}
          onRetry={s.retry}
        />
      )}
    </div>
  );
}
