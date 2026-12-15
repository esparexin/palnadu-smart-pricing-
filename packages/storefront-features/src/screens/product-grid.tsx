import React from 'react';
import type { PublicProductDto } from '@palnadu/contracts';
import { ProductCard } from '../components/storefront/product-card';
import { LoadingState } from '@palnadu/ui/loading-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { EmptyState } from '@palnadu/ui/empty-state';
interface ProductGridContentProps {
  loading: boolean;
  error: string | null;
  products: PublicProductDto[];
  total: number;
  page: number;
  totalPages: number;
  onPageChange: (newPage: number) => void;
  onRetry: () => void;
  onResetFilters: () => void;
}

export function ProductGridContent({
  loading,
  error,
  products,
  total,
  page,
  totalPages,
  onPageChange,
  onRetry,
  onResetFilters,
}: ProductGridContentProps) {
  if (loading) {
    return <LoadingState label="Loading catalogue products..." />;
  }
  if (error) {
    return (
      <ErrorState
        title="Unable to load catalogue"
        message={error}
        retry={onRetry}
        retryLabel="Try Again"
      />
    );
  }
  if (products.length === 0) {
    return (
      <EmptyState
        title="No products found"
        description="No commercial products match your current search or filter criteria in the database."
        action={{ label: 'Clear Filters', onClick: onResetFilters }}
      />
    );
  }
  return (
    <>
      <div className="mb-4 flex items-center justify-between text-xs text-slate-500 font-medium">
        <span>
          Showing {products.length} of {total} products
        </span>
        {totalPages > 1 && (
          <span>
            Page {page} of {totalPages}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((p, index) => (
          <ProductCard key={p.id} product={p} priority={index === 0} />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Previous
          </button>
          <span className="text-sm font-medium text-slate-600">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
