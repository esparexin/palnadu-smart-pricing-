'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { PERMISSION_GROUPS, type BrandResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNotification } from '@palnadu/ui/notification-context';
import { BrandMobileCard, BrandTableRow } from '../components/catalogue/brand-list-items';
import { BrandModal } from '../components/catalogue/brand-modal';
import {
  BrandPaginationBar,
  BrandsFeedbackState,
} from '../components/catalogue/brands-list-feedback';
import { useAuth } from '../context/auth-context';

export default function BrandsPage({ showLogo }: { showLogo?: boolean }) {
  const withLogo = Boolean(showLogo);
  const { hasAnyPermission } = useAuth();
  const canManage = hasAnyPermission(PERMISSION_GROUPS.CATALOGUE_MANAGE);
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const limit = 50;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<BrandResponse | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BrandResponse | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const { notify } = useNotification();

  const loadBrands = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.catalogue.listBrands({
        q: search.trim() || undefined,
        limit,
        offset: page * limit,
      });
      setBrands(res.items);
      setTotal(res.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load brands');
    } finally {
      setIsLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    loadBrands();
  }, [loadBrands]);

  const handleDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await apiClient.catalogue.deleteBrand(pendingDelete.id);
      setPendingDelete(null);
      loadBrands();
    } catch (err: unknown) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete brand',
      });
      setPendingDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  const openCreateBrand = () => {
    setSelectedBrand(null);
    setModalOpen(true);
  };
  const openEditBrand = (b: BrandResponse) => {
    setSelectedBrand(b);
    setModalOpen(true);
  };
  const showMobileBar =
    canManage && !modalOpen && !pendingDelete && !isLoading && !error && brands.length > 0;

  return (
    <div
      className={`space-y-6 ${showMobileBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0' : ''}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Brands</h1>
          <p className="mt-0.5 text-xs text-slate-600">Manufacturer brands ({total}).</p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={openCreateBrand}
            className="hidden md:inline-flex touch-target items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
          >
            + Add Brand
          </button>
        )}
      </div>

      <div>
        <label htmlFor="brand-search" className="sr-only">
          Search brands
        </label>
        <input
          id="brand-search"
          type="search"
          placeholder="Search brands by name or slug..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          className={fieldInputClass(false, 'emerald', 'bg-white sm:max-w-sm')}
        />
      </div>

      <BrandsFeedbackState
        isLoading={isLoading}
        error={error}
        hasBrands={brands.length > 0}
        search={search}
        onRetry={loadBrands}
        onCreate={canManage ? openCreateBrand : undefined}
      />

      {!error && brands.length > 0 && (
        <>
          <div className="space-y-3 md:hidden">
            {brands.map((b) => (
              <BrandMobileCard
                key={b.id}
                brand={b}
                canManage={canManage}
                showLogo={withLogo}
                onEdit={openEditBrand}
                onDelete={setPendingDelete}
              />
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-xs text-slate-600">
                  <tr>
                    {withLogo && (
                      <th scope="col" className="px-6 py-3.5">
                        Logo
                      </th>
                    )}
                    <th scope="col" className="px-6 py-3.5">
                      Brand Name
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Slug
                    </th>
                    <th scope="col" className="px-6 py-3.5">
                      Registered
                    </th>
                    {canManage && (
                      <th scope="col" className="px-6 py-3.5 text-right">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {brands.map((b) => (
                    <BrandTableRow
                      key={b.id}
                      brand={b}
                      canManage={canManage}
                      showLogo={withLogo}
                      onEdit={openEditBrand}
                      onDelete={setPendingDelete}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <BrandPaginationBar
            page={page}
            total={total}
            limit={limit}
            onPrev={() => setPage((p) => Math.max(0, p - 1))}
            onNext={() => setPage((p) => p + 1)}
          />
        </>
      )}

      <MobileActionBar ariaLabel="Brand actions" visible={showMobileBar}>
        <button
          type="button"
          onClick={openCreateBrand}
          className="touch-target flex w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-700"
        >
          + Add Brand
        </button>
      </MobileActionBar>

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        title="Delete Brand"
        message={
          pendingDelete ? `Are you sure you want to delete brand "${pendingDelete.name}"?` : ''
        }
        confirmLabel="Delete Brand"
        busy={isDeleting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDelete(null)}
      />

      <BrandModal
        brand={selectedBrand}
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={loadBrands}
      />
    </div>
  );
}
