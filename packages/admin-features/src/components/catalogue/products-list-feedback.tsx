'use client';

import React from 'react';
import Link from 'next/link';
import { EmptyState } from '@palnadu/ui/empty-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';

export function CreateProductLink({ className }: { className: string }) {
  return (
    <Link href="/admin/products/new" className={className}>
      + Create Product
    </Link>
  );
}

export function ProductsFeedbackState({
  isLoading,
  error,
  hasProducts,
  onRetry,
  onCreate,
}: {
  isLoading: boolean;
  error: string | null;
  hasProducts: boolean;
  onRetry: () => void;
  onCreate?: () => void;
}) {
  if (isLoading && !hasProducts) {
    return <LoadingState variant="table" label="Loading catalogue products..." />;
  }
  if (isLoading && hasProducts) {
    return (
      <p role="status" aria-live="polite" className="text-xs font-medium text-slate-500">
        Refreshing product list...
      </p>
    );
  }
  if (error) {
    return <ErrorState title="Could not load products" message={error} retry={onRetry} />;
  }
  if (!hasProducts) {
    return (
      <EmptyState
        title="No products found"
        description="Try adjusting your search criteria or create a new product."
        action={onCreate ? { label: '+ Create First Product', onClick: onCreate } : undefined}
      />
    );
  }
  return null;
}
