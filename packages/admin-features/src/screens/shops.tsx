'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  buildShopStorefrontPath,
  CANONICAL_PERMISSIONS,
  type ShopWithMembership,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { EmptyState } from '@palnadu/ui/empty-state';
import { ErrorState } from '@palnadu/ui/error-state';
import { LoadingState } from '@palnadu/ui/loading-state';
import { MobileActionBar } from '@palnadu/ui/mobile-action-bar';
import { useNotification } from '@palnadu/ui/notification-context';
import { useAuth } from '../context/auth-context';
import { ShopFormModal } from '../components/shops/shop-form-modal';
import { copyPublicQuoteLink } from '../lib/quote-links';

export default function AdminShopsScreen() {
  const { hasPermission, activeShopId, setActiveShopId, refreshUser } = useAuth();
  const { notify } = useNotification();
  const canManage =
    hasPermission(CANONICAL_PERMISSIONS.SHOP_MANAGE) ||
    hasPermission(CANONICAL_PERMISSIONS.ADMIN_MANAGE) ||
    hasPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE);
  const isSuperAdmin = hasPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE);

  const [shops, setShops] = useState<ShopWithMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalShop, setModalShop] = useState<ShopWithMembership | null | undefined>(undefined);

  const loadShops = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.shops.list();
      setShops(res.items);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load shops');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadShops();
  }, [loadShops]);

  const handleShopSaved = useCallback(async () => {
    await Promise.all([loadShops(), refreshUser()]);
  }, [loadShops, refreshUser]);

  if (loading) return <LoadingState label="Loading shops..." />;
  if (error) return <ErrorState title="Shops Error" message={error} retry={loadShops} />;

  const showMobileBar = canManage && modalShop === undefined && shops.length > 0;

  return (
    <div
      className={`space-y-6 ${showMobileBar ? 'pb-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:pb-0' : ''}`}
    >
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-bold text-2xl text-slate-900 tracking-tight">Shops</h1>
        {canManage && (
          <button
            type="button"
            onClick={() => setModalShop(null)}
            className="touch-target hidden rounded-md bg-accent px-4 py-2 font-medium text-sm text-white hover:bg-accent-hover md:inline-flex"
          >
            New Shop
          </button>
        )}
      </div>

      {shops.length === 0 ? (
        <EmptyState
          title="No shops assigned"
          description="Create a shop to manage its profile."
          action={canManage ? { label: 'New Shop', onClick: () => setModalShop(null) } : undefined}
        />
      ) : (
        <>
          <div className="space-y-3 md:hidden">
            {shops.map((shop) => {
              const editable = canManage && (isSuperAdmin || shop.membership?.role === 'owner');
              const storefrontPath = buildShopStorefrontPath(shop.slug);
              return (
                <div key={shop.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex flex-col gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate font-semibold text-slate-900 text-sm">{shop.name}</p>
                        {shop.id === activeShopId && (
                          <span className="shrink-0 rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800 text-xs">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="truncate font-mono text-slate-500 text-xs">{storefrontPath}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2">
                      {shop.id !== activeShopId && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveShopId(shop.id);
                            notify({
                              type: 'info',
                              message: `Switched active shop to ${shop.name}`,
                            });
                          }}
                          className="touch-target rounded-md px-2 font-medium text-blue-700 text-xs hover:bg-blue-50 hover:text-blue-800"
                        >
                          Switch
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          void copyPublicQuoteLink(storefrontPath, notify, 'Storefront link')
                        }
                        className="touch-target rounded-md px-2 font-medium text-slate-700 text-xs hover:bg-slate-100 hover:text-slate-900"
                      >
                        Copy Link
                      </button>
                      {editable && (
                        <button
                          type="button"
                          onClick={() => setModalShop(shop)}
                          className="touch-target shrink-0 rounded-md px-2 font-medium text-emerald-700 text-xs hover:bg-emerald-50"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden overflow-hidden rounded-lg border border-slate-200 bg-white md:block">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Shop
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Slug
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Role
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {shops.map((shop) => {
                  const editable = canManage && (isSuperAdmin || shop.membership?.role === 'owner');
                  const storefrontPath = buildShopStorefrontPath(shop.slug);
                  return (
                    <tr key={shop.id}>
                      <td className="px-4 py-3 font-medium text-slate-900">{shop.name}</td>
                      <td className="px-4 py-3 font-mono text-slate-600 text-xs">
                        {storefrontPath}
                      </td>
                      <td className="px-4 py-3 text-slate-600 capitalize">
                        {shop.membership?.role ?? 'super_admin'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {shop.id !== activeShopId ? (
                            <button
                              type="button"
                              onClick={() => {
                                setActiveShopId(shop.id);
                                notify({
                                  type: 'info',
                                  message: `Switched active shop to ${shop.name}`,
                                });
                              }}
                              className="touch-target rounded-md px-2 font-medium text-blue-700 text-xs hover:bg-blue-50 hover:text-blue-800"
                            >
                              Switch
                            </button>
                          ) : (
                            <span className="rounded bg-emerald-100 px-2 py-0.5 font-medium text-emerald-800 text-xs">
                              Active
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              void copyPublicQuoteLink(storefrontPath, notify, 'Storefront link')
                            }
                            className="touch-target rounded-md px-2 font-medium text-slate-700 text-xs hover:bg-slate-100 hover:text-slate-900"
                          >
                            Copy Link
                          </button>
                          {editable && (
                            <button
                              type="button"
                              onClick={() => setModalShop(shop)}
                              className="touch-target rounded-md px-2 font-medium text-emerald-700 text-xs hover:bg-emerald-50 hover:text-emerald-800"
                            >
                              Edit
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      <MobileActionBar ariaLabel="Shop actions" visible={showMobileBar}>
        <button
          type="button"
          onClick={() => setModalShop(null)}
          className="touch-target w-full rounded-md bg-accent px-4 py-2.5 font-medium text-sm text-white hover:bg-accent-hover"
        >
          New Shop
        </button>
      </MobileActionBar>

      {modalShop !== undefined && (
        <ShopFormModal
          key={modalShop?.id ?? 'new-shop'}
          shop={modalShop}
          onClose={() => setModalShop(undefined)}
          onSuccess={handleShopSaved}
        />
      )}
    </div>
  );
}
