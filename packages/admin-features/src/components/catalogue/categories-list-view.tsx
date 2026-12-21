'use client';

import React from 'react';
import { EmptyState } from '@palnadu/ui/empty-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import type { CategoryTreeRow } from '../../lib/category-hierarchy';
import {
  CategoryMobileCard,
  CategoryTableRow,
  type CategoryRowActions,
} from './category-list-items';

export function CategoriesContent({
  isLoading,
  error,
  treeRows,
  search,
  canManage,
  rowActions,
  onRetry,
  onAddRoot,
}: {
  isLoading: boolean;
  error: string | null;
  treeRows: CategoryTreeRow[];
  search: string;
  canManage: boolean;
  rowActions: CategoryRowActions;
  onRetry: () => void;
  onAddRoot: () => void;
}) {
  if (isLoading) return <LoadingState label="Loading categories..." />;
  if (error)
    return <ErrorState title="Could not load categories" message={error} retry={onRetry} />;
  if (treeRows.length === 0) {
    return (
      <EmptyState
        title="No categories found"
        description={
          search
            ? 'No categories matched your search criteria.'
            : 'Create categories or switch tabs to organize products and category-specific fields.'
        }
        action={canManage ? { label: '+ Create Category', onClick: onAddRoot } : undefined}
      />
    );
  }
  return (
    <>
      <div className="space-y-2.5 md:hidden">
        {treeRows.map((row) => (
          <CategoryMobileCard key={row.category.id} row={row} {...rowActions} />
        ))}
      </div>
      <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Category
                </th>
                <th scope="col" className="px-5 py-3">
                  Slug
                </th>
                <th scope="col" className="px-5 py-3">
                  Storefront
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {treeRows.map((row) => (
                <CategoryTableRow key={row.category.id} row={row} {...rowActions} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
