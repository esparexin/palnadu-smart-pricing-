'use client';

import React from 'react';
import { EmptyState } from '@palnadu/ui/empty-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';

export function BrandsFeedbackState({
  isLoading,
  error,
  hasBrands,
  search,
  onRetry,
  onCreate,
}: {
  isLoading: boolean;
  error: string | null;
  hasBrands: boolean;
  search: string;
  onRetry: () => void;
  onCreate?: () => void;
}) {
  if (isLoading && !hasBrands) {
    return <LoadingState variant="table" label="Loading catalogue brands..." />;
  }
  if (error && !isLoading) {
    return <ErrorState title="Could not load brands" message={error} retry={onRetry} />;
  }
  if (!isLoading && !error && !hasBrands) {
    return (
      <EmptyState
        title="No brands found"
        description={
          search
            ? 'No brands matched your search criteria.'
            : 'Create your first brand to organize products.'
        }
        action={onCreate ? { label: '+ Create First Brand', onClick: onCreate } : undefined}
      />
    );
  }
  if (isLoading && hasBrands) {
    return (
      <p role="status" aria-live="polite" className="text-xs font-medium text-slate-500">
        Refreshing brands...
      </p>
    );
  }
  return null;
}

export function BrandPaginationBar({
  page,
  total,
  limit,
  onPrev,
  onNext,
}: {
  page: number;
  total: number;
  limit: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  const totalPages = Math.ceil(total / limit);
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs text-slate-600 shadow-sm">
      <span>
        Page {page + 1} of {totalPages} ({total} items)
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={page === 0}
          onClick={onPrev}
          className="touch-target rounded border border-slate-200 px-3 py-1 font-medium disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={page + 1 >= totalPages}
          onClick={onNext}
          className="touch-target rounded border border-slate-200 px-3 py-1 font-medium disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}
