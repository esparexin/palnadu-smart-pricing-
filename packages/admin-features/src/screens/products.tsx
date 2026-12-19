'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import ProductDetailWorkflow from '../components/workflows/product-detail';
import ProductCreateWorkflow from '../components/workflows/product-create';
import { buildDuplicateDraft, type ProductFormDraft } from '../lib/dynamic-specs';

import {
  PERMISSION_GROUPS,
  type AdminProductListItem,
  type BrandResponse,
  type ProductStatus,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { EmptyState } from '@palnadu/ui/empty-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../context/auth-context';
import { ProductFiltersBar } from '../components/catalogue/product-filters-bar';
import { fetchAllPaginated } from '../lib/catalogue-pagination';

function statusBadgeClass(status: AdminProductListItem['status']): string {
  if (status === 'published') return 'bg-emerald-50 text-emerald-700';
  if (status === 'draft') return 'bg-slate-100 text-slate-700';
  return 'bg-amber-50 text-amber-800';
}

function ProductMobileCard({
  product: p,
  brandName,
  onOpen,
  onDuplicate,
  onDelete,
}: {
  product: AdminProductListItem;
  brandName?: string;
  onOpen: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (product: AdminProductListItem) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onOpen(p.id)}
            className="text-left font-semibold text-sm text-slate-900 hover:text-emerald-700 focus:outline-none focus-visible:underline break-words"
          >
            {p.name}
          </button>
          <div className="mt-0.5 font-mono text-xs text-slate-500 break-all">
            {p.model ? `${p.model} · ` : ''}
            {p.slug}
          </div>
        </div>
        <span
          className={`shrink-0 inline-flex items-center rounded-full px-2.5 py-0.5 font-medium text-xs capitalize ${statusBadgeClass(p.status)}`}
        >
          {p.status}
        </span>
      </div>
      <div className="flex items-center justify-between text-xs border-t border-slate-100 pt-2.5">
        <span className="text-slate-600">{brandName ?? 'No brand'}</span>
        <span className="font-mono font-semibold text-slate-900">
          ₹{(p.offerPricePaise / 100).toFixed(2)}
        </span>
      </div>
      <div className="flex items-center justify-end gap-2" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate(p.id);
          }}
          className="touch-target inline-flex items-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Duplicate
        </button>
        <Link
          href={`/admin/products/${p.id}`}
          onClick={(e) => {
            e.stopPropagation();
            if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
              e.preventDefault();
              onOpen(p.id);
            }
          }}
          className="touch-target inline-flex items-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
        >
          Edit
        </Link>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(p);
          }}
          className="touch-target inline-flex items-center rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

function ProductTableRow({
  product: p,
  brandName,
  onOpen,
  onDuplicate,
  onDelete,
}: {
  product: AdminProductListItem;
  brandName?: string;
  onOpen: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (product: AdminProductListItem) => void;
}) {
  return (
    <tr onClick={() => onOpen(p.id)} className="hover:bg-slate-50/80 cursor-pointer transition">
      <td className="px-6 py-4">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen(p.id);
          }}
          className="text-left font-semibold text-slate-900 hover:text-emerald-700 transition focus:outline-none focus-visible:underline break-words"
        >
          {p.name}
        </button>
        <div className="font-mono text-xs text-slate-400 break-all">
          {p.model ? `Model: ${p.model} | ` : ''}slug: {p.slug}
        </div>
      </td>
      <td className="px-6 py-4 text-xs text-slate-600">
        {brandName ? (
          <span className="font-medium text-slate-800">{brandName}</span>
        ) : (
          <span className="text-slate-400 italic">—</span>
        )}
      </td>
      <td className="px-6 py-4">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-medium text-xs capitalize ${statusBadgeClass(p.status)}`}
        >
          {p.status}
        </span>
      </td>
      <td className="px-6 py-4 font-mono text-xs">
        <div className="font-semibold text-slate-900">₹{(p.offerPricePaise / 100).toFixed(2)}</div>
        {p.mrpPaise > 0 && (
          <div className="text-[11px] text-slate-400 line-through">
            MRP ₹{(p.mrpPaise / 100).toFixed(2)}
          </div>
        )}
      </td>
      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate(p.id);
            }}
            className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Duplicate
          </button>
          <Link
            href={`/admin/products/${p.id}`}
            onClick={(e) => {
              e.stopPropagation();
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey) {
                e.preventDefault();
                onOpen(p.id);
              }
            }}
            className="touch-target rounded px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(p);
            }}
            className="touch-target rounded px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}

function CreateProductLink({ className, onOpen }: { className: string; onOpen: () => void }) {
  return (
    <Link
      href="/admin/products/new"
      onClick={(event) => {
        if (!event.metaKey && !event.ctrlKey && !event.shiftKey) {
          event.preventDefault();
          onOpen();
        }
      }}
      className={className}
    >
      + Create Product
    </Link>
  );
}

type ProductWorkflowState =
  null | { mode: 'new'; draft?: ProductFormDraft } | { mode: 'edit'; productId: string };

function ProductWorkflowModal({
  workflow,
  onClose,
  onCreated,
  onSaved,
  onDuplicateDraft,
}: {
  workflow: ProductWorkflowState;
  onClose: () => void;
  onCreated: (id: string) => void;
  onSaved: () => void;
  onDuplicateDraft: (draft: ProductFormDraft) => void;
}) {
  if (!workflow) return null;
  const title =
    workflow.mode === 'new'
      ? workflow.draft
        ? 'Duplicate Product'
        : 'Create Product'
      : 'Product Details';
  return (
    <WorkflowDialog size="xl" title={title} onClose={onClose}>
      {workflow.mode === 'new' ? (
        <ProductCreateWorkflow
          key={workflow.draft ? `dup-${workflow.draft.slug}` : 'new'}
          initialDraft={workflow.draft}
          onClose={onClose}
          onCreated={onCreated}
          onSavedSimilar={onSaved}
        />
      ) : (
        <ProductDetailWorkflow
          key={workflow.productId}
          productId={workflow.productId}
          onClose={onClose}
          onSaved={onSaved}
          onDuplicate={(prod) => onDuplicateDraft(buildDuplicateDraft(prod))}
        />
      )}
    </WorkflowDialog>
  );
}

function ProductsFeedbackState({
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

export default function ProductsPage() {
  const { hasAnyPermission } = useAuth();
  const canManage = hasAnyPermission(PERMISSION_GROUPS.CATALOGUE_MANAGE);
  const [workflow, setWorkflow] = useState<ProductWorkflowState>(null);
  const [products, setProducts] = useState<AdminProductListItem[]>([]);
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  const [total, setTotal] = useState(0);

  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [page, setPage] = useState(0);
  const limit = 20;

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AdminProductListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify } = useNotification();

  const loadData = useCallback(
    async (quiet = false) => {
      if (!quiet) setIsLoading(true);
      setError(null);
      try {
        const [prodRes, allBrands] = await Promise.all([
          apiClient.catalogue.listProducts({
            q: search.trim() || undefined,
            brandId: selectedBrand || undefined,
            status: selectedStatus ? (selectedStatus as ProductStatus) : undefined,
            limit,
            offset: page * limit,
          }),
          fetchAllPaginated<BrandResponse>((offset, brandLimit) =>
            apiClient.catalogue.listBrands({ limit: brandLimit, offset }),
          ),
        ]);
        setProducts(prodRes.items);
        setTotal(prodRes.total);
        setBrands(allBrands);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load products');
      } finally {
        setIsLoading(false);
      }
    },
    [search, selectedBrand, selectedStatus, page],
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await apiClient.catalogue.deleteProduct(pendingDelete.id);
      setPendingDelete(null);
      loadData();
    } catch (err: unknown) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete product',
      });
      setPendingDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDuplicate = async (productId: string) => {
    try {
      const detail = await apiClient.catalogue.getProduct(productId);
      setWorkflow({ mode: 'new', draft: buildDuplicateDraft(detail) });
    } catch (err: unknown) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to load product for duplication',
      });
    }
  };

  const brandMap = new Map(brands.map((b) => [b.id, b.name]));
  const totalPages = Math.ceil(total / limit);
  const showMobileBar =
    canManage && !workflow && !pendingDelete && !isLoading && !error && products.length > 0;

  return (
    <div
      className={`space-y-6 ${showMobileBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0' : ''}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl text-slate-900 tracking-tight">
            Products &amp; Pricing
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Authoritative product master, specifications and base pricing ({total} total).
          </p>
        </div>
        {canManage && (
          <CreateProductLink
            onOpen={() => setWorkflow({ mode: 'new' })}
            className="hidden md:inline-flex touch-target items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 font-medium text-sm text-white hover:bg-emerald-700"
          />
        )}
      </div>

      <ProductFiltersBar
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(0);
        }}
        selectedBrand={selectedBrand}
        onBrandChange={(val) => {
          setSelectedBrand(val);
          setPage(0);
        }}
        brands={brands}
        selectedStatus={selectedStatus}
        onStatusChange={(val) => {
          setSelectedStatus(val);
          setPage(0);
        }}
      />

      <ProductsFeedbackState
        isLoading={isLoading}
        error={error}
        hasProducts={products.length > 0}
        onRetry={() => void loadData()}
        onCreate={canManage ? () => setWorkflow({ mode: 'new' }) : undefined}
      />

      {!error && products.length > 0 && (
        <div className="space-y-4">
          <div className="md:hidden space-y-3">
            {products.map((p) => (
              <ProductMobileCard
                key={p.id}
                product={p}
                brandName={p.brandId ? brandMap.get(p.brandId) : undefined}
                onOpen={(id) => setWorkflow({ mode: 'edit', productId: id })}
                onDuplicate={(id) => void handleDuplicate(id)}
                onDelete={setPendingDelete}
              />
            ))}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-xs text-slate-600">
                  <tr>
                    <th scope="col" className="px-6 py-3.5">
                      Product / Model
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Brand
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Base Pricing (₹)
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <ProductTableRow
                      key={p.id}
                      product={p}
                      brandName={p.brandId ? brandMap.get(p.brandId) : undefined}
                      onOpen={(id) => setWorkflow({ mode: 'edit', productId: id })}
                      onDuplicate={(id) => void handleDuplicate(id)}
                      onDelete={setPendingDelete}
                    />
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3 text-xs text-slate-500">
                <span>
                  Page {page + 1} of {totalPages} ({total} items)
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={page === 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="touch-target rounded border border-slate-200 px-3 py-1 font-medium disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page + 1 >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="touch-target rounded border border-slate-200 px-3 py-1 font-medium disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      <MobileActionBar ariaLabel="Product actions" visible={showMobileBar}>
        <CreateProductLink
          onOpen={() => setWorkflow({ mode: 'new' })}
          className="touch-target flex w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-700"
        />
      </MobileActionBar>
      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title="Delete Product"
        message={
          pendingDelete ? `Are you sure you want to delete product "${pendingDelete.name}"?` : ''
        }
        confirmLabel="Delete Product"
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />
      <ProductWorkflowModal
        workflow={workflow}
        onClose={() => setWorkflow(null)}
        onCreated={() => {
          setWorkflow(null);
          notify({ type: 'success', message: 'Product created.' });
          void loadData(true);
        }}
        onSaved={() => {
          void loadData(true);
        }}
        onDuplicateDraft={(draft) => setWorkflow({ mode: 'new', draft })}
      />
    </div>
  );
}
