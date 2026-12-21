import React from 'react';
import type { PublicProductDto } from '@palnadu/contracts';
import { ProductCard } from '../components/storefront/product-card';
import { CatalogueSkeleton } from './catalogue-skeleton';
import { ErrorState } from '@palnadu/ui/error-state';
import { EmptyState } from '@palnadu/ui/empty-state';

interface ProductGridContentProps {
  loading: boolean;
  error: string | null;
  products: PublicProductDto[];
  total: number;
  page: number;
  totalPages: number;
  sidebarOpen?: boolean;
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
  sidebarOpen = false,
  onPageChange,
  onRetry,
  onResetFilters,
}: ProductGridContentProps) {
  if (loading) {
    return <CatalogueSkeleton />;
  }
  if (error) {
    return (
      <ErrorState
        title="Unable to load products"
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
        description="Try another search or clear your filters."
        action={{ label: 'Clear Filters', onClick: onResetFilters }}
      />
    );
  }

  return (
    <>
      <div
        role="status"
        className="mb-2 flex items-center justify-between text-xs font-medium text-ink-muted lg:hidden"
      >
        <span>
          {products.length} of {total} {total === 1 ? 'product' : 'products'}
        </span>
        {totalPages > 1 && (
          <span className="sq-tabular">
            Page {page} of {totalPages}
          </span>
        )}
      </div>

      <div
        className={`grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:grid-cols-3 sm:gap-3 ${
          sidebarOpen ? 'lg:grid-cols-3 xl:grid-cols-4' : 'lg:grid-cols-4 xl:grid-cols-5'
        }`}
      >
        {products.map((p, index) => (
          <ProductCard key={p.id} product={p} priority={index === 0} />
        ))}
      </div>

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            className="sq-press flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-line bg-surface-card px-4 py-2 text-sm font-medium text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
          >
            Previous
          </button>
          <span className="sq-tabular text-sm font-medium text-ink-muted">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            className="sq-press flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-line bg-surface-card px-4 py-2 text-sm font-medium text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
