'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { BrandResponse } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { EmptyState } from '@palnadu/ui/empty-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { useNotification } from '@palnadu/ui/notification-context';
import { BrandModal } from '../components/catalogue/brand-modal';
import { BrandLogo } from '../components/catalogue/brand-logo';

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
  onCreate: () => void;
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
        action={{ label: '+ Create First Brand', onClick: onCreate }}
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
  const [brands, setBrands] = useState<BrandResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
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
        limit: 50,
        offset: 0,
      });
      setBrands(res.items);
      setTotal(res.total);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load brands');
    } finally {
      setIsLoading(false);
    }
  }, [search]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl text-slate-900 tracking-tight">Brands</h1>
          <p className="mt-1 text-xs text-slate-600">
            Manage manufacturer brands and associated product identifiers ({total} total).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedBrand(null);
            setModalOpen(true);
          }}
          className="hidden md:inline-flex touch-target items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 font-medium text-sm text-white hover:bg-emerald-700"
        >
          + Add Brand
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label htmlFor="brand-search" className="sr-only">
          Search brands
        </label>
        <input
          id="brand-search"
          type="search"
          placeholder="Search brands by name or slug..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="touch-target w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none sm:max-w-xs"
        />
      </div>

      <BrandsFeedbackState
        isLoading={isLoading}
        error={error}
        hasBrands={brands.length > 0}
        search={search}
        onRetry={loadBrands}
        onCreate={() => {
          setSelectedBrand(null);
          setModalOpen(true);
        }}
      />

      {!error && brands.length > 0 && (
        <>
          <div className="md:hidden space-y-3">
            {brands.map((b) => (
              <div
                key={b.id}
                onClick={() => {
                  setSelectedBrand(b);
                  setModalOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    setSelectedBrand(b);
                    setModalOpen(true);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`Edit brand ${b.name}`}
                className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-sm text-slate-900 break-words">{b.name}</div>
                    <div className="font-mono text-xs text-slate-500 break-all">{b.slug}</div>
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
                    <th scope="col" className="px-6 py-3.5 text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {brands.map((b) => (
                    <tr
                      key={b.id}
                      onClick={() => {
                        setSelectedBrand(b);
                        setModalOpen(true);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedBrand(b);
                          setModalOpen(true);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`Edit brand ${b.name}`}
                      className="hover:bg-slate-50/70 cursor-pointer transition focus-visible:outline-none focus-visible:bg-slate-100 focus-visible:ring-2 focus-visible:ring-emerald-500"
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
                      <td className="px-6 py-4 font-semibold text-slate-900 break-words">
                        {b.name}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-500 break-all">
                        {b.slug}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </td>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {!modalOpen && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 p-3.5 shadow-lg backdrop-blur pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => {
              setSelectedBrand(null);
              setModalOpen(true);
            }}
            className="touch-target flex w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 font-semibold text-sm text-white shadow-sm hover:bg-emerald-700"
          >
            + Add Brand
          </button>
        </div>
      )}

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
