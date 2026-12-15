import React from 'react';
import type { useCatalogue } from './use-catalogue';

type SearchProps = Pick<
  ReturnType<typeof useCatalogue>,
  | 'search'
  | 'setSearch'
  | 'submitSearch'
  | 'isMobileSearchOpen'
  | 'setIsMobileSearchOpen'
  | 'setPage'
>;

export function CatalogueSearch({
  search,
  setSearch,
  submitSearch,
  isMobileSearchOpen,
  setIsMobileSearchOpen,
  setPage,
}: SearchProps) {
  return (
    <section
      className={`${
        isMobileSearchOpen ? 'block' : 'hidden md:block'
      } sticky top-[61px] z-20 border-b border-slate-200 bg-white/95 backdrop-blur py-2.5 sm:py-3.5 shadow-sm transition-all`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitSearch();
          }}
          className="relative mx-auto max-w-2xl"
        >
          <label htmlFor="catalogue-search" className="sr-only">
            Search Catalogue
          </label>
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-4 text-slate-400">
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </span>
            <input
              id="catalogue-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search products by name, model, SKU, or brand..."
              className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-slate-50/50 pl-11 pr-24 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
            <div className="absolute right-3 flex items-center gap-1">
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(1);
                  }}
                  className="p-1.5 text-slate-400 hover:text-slate-600 focus:outline-none rounded-lg"
                  aria-label="Clear search"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsMobileSearchOpen(false)}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 focus:outline-none md:hidden"
                aria-label="Close search"
              >
                Close
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  );
}
