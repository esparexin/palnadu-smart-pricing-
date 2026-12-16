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
      className="sticky top-[69px] z-20 border-b border-slate-200 bg-white px-4 py-2 sm:px-6"
      onSubmit={(e) => {
        e.preventDefault();
        submitSearch();
      }}
    >
      <div className="relative mx-auto max-w-2xl">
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
          placeholder="Search products, models or brands"
          className="min-h-[46px] w-full rounded-lg border border-slate-300 bg-slate-50 pl-10 pr-2 text-base placeholder:text-slate-500 focus:border-blue-600 focus:bg-white"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="pointer-events-none absolute left-3 top-3 h-5 w-5 text-slate-500"
        >
          <circle cx="10" cy="10" r="7" />
          <path d="m15 15 6 6" />
        </svg>
        {search && (
          <button
            type="button"
            aria-label="Clear search"
            className="absolute inset-y-0 right-0 w-12 text-xl text-slate-600"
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
