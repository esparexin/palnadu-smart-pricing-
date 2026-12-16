import React from 'react';

export function CatalogueSkeleton() {
  return (
    <div role="status" aria-live="polite" aria-label="Loading products">
      <span className="sr-only">Loading products...</span>
      <div className="mb-4 h-4 w-40 animate-pulse motion-reduce:animate-none rounded bg-slate-200" />
      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        aria-hidden="true"
      >
        {[0, 1, 2, 3].map((key) => (
          <div key={key} className="rounded-xl border border-slate-200 bg-white">
            <div className="aspect-video animate-pulse motion-reduce:animate-none rounded-t-xl bg-slate-100" />
            <div className="space-y-4 p-4">
              <div className="h-4 w-1/3 animate-pulse motion-reduce:animate-none rounded bg-slate-100" />
              <div className="h-6 w-3/4 animate-pulse motion-reduce:animate-none rounded bg-slate-200" />
              <div className="h-16 animate-pulse motion-reduce:animate-none rounded bg-slate-100" />
              <div className="h-11 animate-pulse motion-reduce:animate-none rounded-lg bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
