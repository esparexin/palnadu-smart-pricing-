import React from 'react';

export function CatalogueSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading products">
      <span className="sr-only">Loading products...</span>
      <div className="mb-2.5 h-4 w-32 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
      <div
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4"
        aria-hidden="true"
      >
        {[0, 1, 2, 3].map((key) => (
          <div
            key={key}
            className="flex flex-row overflow-hidden rounded-xl border border-slate-200 bg-white sm:flex-col"
          >
            <div className="h-28 w-24 shrink-0 animate-pulse bg-slate-100 motion-reduce:animate-none sm:aspect-[4/3] sm:h-auto sm:w-full" />
            <div className="flex-1 space-y-2.5 p-3 sm:p-3.5">
              <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
              <div className="h-10 animate-pulse rounded-lg bg-slate-200 motion-reduce:animate-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
