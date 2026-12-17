import React from 'react';

interface SearchProps {
  search: string;
  setSearch: (value: string) => void;
  submitSearch: () => void;
  busy: boolean;
}

export function CatalogueSearch({ search, setSearch, submitSearch, busy }: SearchProps) {
  return (
    <form
      role="search"
      className="w-full sm:max-w-xl"
      onSubmit={(e) => {
        e.preventDefault();
        submitSearch();
      }}
    >
      <div className="relative">
        <label htmlFor="catalogue-search" className="sr-only">
          Search Catalogue
        </label>
        <input
          id="catalogue-search"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products, models, or brands..."
          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-10 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:outline-none focus:ring-1 focus:ring-blue-600 sm:text-sm"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
        {search && (
          <button
            type="button"
            aria-label="Clear search"
            className="absolute inset-y-0 right-0 inline-flex min-w-[44px] items-center justify-center text-lg text-slate-500 hover:text-slate-800"
            onClick={() => {
              setSearch('');
              document.getElementById('catalogue-search')?.focus();
            }}
          >
            ×
          </button>
        )}
        <span role="status" className="sr-only">
          {busy ? 'Searching catalogue…' : ''}
        </span>
      </div>
    </form>
  );
}
