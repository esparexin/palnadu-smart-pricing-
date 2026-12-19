import React from 'react';

export function CatalogueSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading products">
      <span className="sr-only">Loading products...</span>
      <div className="mb-2.5 h-4 w-32 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
      <div
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5"
        aria-hidden="true"
      >
        {[0, 1, 2, 3, 4].map((key) => (
          <div key={key} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="h-32 animate-pulse bg-slate-100 motion-reduce:animate-none sm:h-36" />
            <div className="space-y-2 p-2.5">
              <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100 motion-reduce:animate-none" />
              <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200 motion-reduce:animate-none" />
              <div className="h-9 animate-pulse rounded-lg bg-slate-200 motion-reduce:animate-none" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
