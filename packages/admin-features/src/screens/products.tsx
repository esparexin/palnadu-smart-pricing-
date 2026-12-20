'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  PERMISSION_GROUPS,
  type AdminProductListItem,
  type BrandResponse,
  type ProductStatus,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNotification } from '@palnadu/ui/notification-context';
import { ProductFiltersBar } from '../components/catalogue/product-filters-bar';
import { ProductMobileCard, ProductTableRow } from '../components/catalogue/product-list-items';
import {
  CreateProductLink,
  ProductsFeedbackState,
} from '../components/catalogue/products-list-feedback';
import { useAuth } from '../context/auth-context';
import { fetchAllPaginated } from '../lib/catalogue-pagination';

export default function ProductsPage() {
  const router = useRouter();
  const { hasAnyPermission } = useAuth();
  const canManage = hasAnyPermission(PERMISSION_GROUPS.CATALOGUE_MANAGE);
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

  const brandMap = new Map(brands.map((b) => [b.id, b.name]));
  const totalPages = Math.ceil(total / limit);
  const showMobileBar = canManage && !pendingDelete && !isLoading && !error && products.length > 0;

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
          <CreateProductLink className="hidden md:inline-flex touch-target items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 font-medium text-sm text-white hover:bg-emerald-700" />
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
        onCreate={canManage ? () => router.push('/admin/products/new') : undefined}
      />

      {!error && products.length > 0 && (
        <div className="space-y-4">
          <div className="md:hidden space-y-3">
            {products.map((p) => (
              <ProductMobileCard
                key={p.id}
                product={p}
                brandName={p.brandId ? brandMap.get(p.brandId) : undefined}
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
                      onOpen={(id) => router.push(`/admin/products/${id}`)}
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
        <CreateProductLink className="touch-target flex w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-700" />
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
    </div>
  );
}
