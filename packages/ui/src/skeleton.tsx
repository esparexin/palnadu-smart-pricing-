import React from 'react';

export function TableSkeleton({
  label = 'Loading table...',
  rows = 5,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="border-b border-slate-100 bg-slate-50 px-5 py-3.5">
          <div className="h-4 w-48 animate-pulse motion-reduce:animate-none rounded bg-slate-200" />
        </div>
        <div className="divide-y divide-slate-100 p-5 space-y-4">
          {Array.from({ length: rows }, (_, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4 pt-3 first:pt-0">
              <div className="space-y-2 flex-1">
                <div className="h-4 w-2/5 animate-pulse motion-reduce:animate-none rounded bg-slate-200" />
                <div className="h-3 w-1/4 animate-pulse motion-reduce:animate-none rounded bg-slate-100" />
              </div>
              <div className="h-6 w-20 animate-pulse motion-reduce:animate-none rounded-full bg-slate-100" />
              <div className="h-9 w-24 animate-pulse motion-reduce:animate-none rounded-lg bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CardsSkeleton({
  label = 'Loading items...',
  count = 4,
}: {
  label?: string;
  count?: number;
}) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {Array.from({ length: count }, (_, idx) => (
          <div key={idx} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="aspect-video rounded-lg animate-pulse motion-reduce:animate-none bg-slate-100" />
            <div className="mt-4 space-y-3">
              <div className="h-3.5 w-1/3 animate-pulse motion-reduce:animate-none rounded bg-slate-100" />
              <div className="h-5 w-3/4 animate-pulse motion-reduce:animate-none rounded bg-slate-200" />
              <div className="h-10 animate-pulse motion-reduce:animate-none rounded-lg bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DetailSkeleton({ label = 'Loading details...' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-6">
      <span className="sr-only">{label}</span>
      <div
        aria-hidden="true"
        className="grid grid-cols-1 gap-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-2"
      >
        <div className="aspect-[4/3] rounded-xl animate-pulse motion-reduce:animate-none bg-slate-100" />
        <div className="space-y-4">
          <div className="h-4 w-1/4 animate-pulse motion-reduce:animate-none rounded bg-slate-100" />
          <div className="h-8 w-3/4 animate-pulse motion-reduce:animate-none rounded bg-slate-200" />
          <div className="h-20 w-full animate-pulse motion-reduce:animate-none rounded bg-slate-100" />
          <div className="h-11 w-48 animate-pulse motion-reduce:animate-none rounded-lg bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton({ label = 'Loading page...' }: { label?: string }) {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="h-8 w-56 animate-pulse motion-reduce:animate-none rounded bg-slate-200" />
      <CardsSkeleton label={label} count={4} />
    </div>
  );
}
