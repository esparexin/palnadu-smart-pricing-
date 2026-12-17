'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { PERMISSION_GROUPS, type BrandResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { EmptyState } from '@palnadu/ui/empty-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../context/auth-context';
import { BrandModal } from '../components/catalogue/brand-modal';
import { BrandLogo } from '@palnadu/ui/brand-logo';
import { fieldInputClass } from '@palnadu/ui/form-field';

function BrandsFeedbackState({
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

export default function BrandsPage({ showLogo = false }: { showLogo?: boolean }) {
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
          <div className="md:hidden space-y-3">
            {brands.map((b) => (
              <div
                key={b.id}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {canManage ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBrand(b);
                          setModalOpen(true);
                        }}
                        className="break-words text-left text-sm font-semibold text-slate-900 hover:text-emerald-700 focus:outline-none focus-visible:underline"
                      >
                        {b.name}
                      </button>
                    ) : (
                      <div className="break-words text-sm font-semibold text-slate-900">
                        {b.name}
                      </div>
                    )}
                    <div className="break-all font-mono text-xs text-slate-500">{b.slug}</div>
                  </div>
                  {showLogo && (
                    <BrandLogo
                      slug={b.slug}
                      name={b.name}
                      className="h-6 w-auto max-w-[72px] object-contain"
                      fallbackClassName="text-[10px] font-semibold text-slate-400"
                    />
                  )}
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                  <span>{new Date(b.createdAt).toLocaleDateString()}</span>
                  {canManage && (
                    <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedBrand(b);
                          setModalOpen(true);
                        }}
                        className="touch-target rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(b)}
                        className="touch-target rounded-lg border border-red-200 px-3 py-1.5 font-medium text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-xs text-slate-600">
                  <tr>
                    {showLogo && (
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
                    <tr
                      key={b.id}
                      onClick={
                        canManage
                          ? () => {
                              setSelectedBrand(b);
                              setModalOpen(true);
                            }
                          : undefined
                      }
                      className={
                        canManage ? 'cursor-pointer transition hover:bg-slate-50/70' : undefined
                      }
                    >
                      {showLogo && (
                        <td className="px-6 py-3">
                          <div className="flex h-8 w-24 items-center justify-center rounded border border-slate-100 bg-slate-50/50 p-1">
                            <BrandLogo
                              slug={b.slug}
                              name={b.name}
                              className="h-6 w-auto max-w-[80px] object-contain"
                              fallbackClassName="text-[10px] font-semibold text-slate-400"
                            />
                          </div>
                        </td>
                      )}
                      <td className="break-words px-6 py-4 font-semibold text-slate-900">
                        {canManage ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBrand(b);
                              setModalOpen(true);
                            }}
                            className="text-left hover:text-emerald-700 focus:outline-none focus-visible:underline"
                          >
                            {b.name}
                          </button>
                        ) : (
                          b.name
                        )}
                      </td>
                      <td className="break-all px-6 py-4 font-mono text-xs text-slate-500">
                        {b.slug}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </td>
                      {canManage && (
                        <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedBrand(b);
                                setModalOpen(true);
                              }}
                              className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPendingDelete(b);
                              }}
                              className="touch-target rounded px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {Math.ceil(total / limit) > 1 && (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs text-slate-600 shadow-sm">
              <span>
                Page {page + 1} of {Math.ceil(total / limit)} ({total} items)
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
                  disabled={page + 1 >= Math.ceil(total / limit)}
                  onClick={() => setPage((p) => p + 1)}
                  className="touch-target rounded border border-slate-200 px-3 py-1 font-medium disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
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
