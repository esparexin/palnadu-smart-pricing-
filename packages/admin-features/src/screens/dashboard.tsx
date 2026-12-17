'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PERMISSION_GROUPS } from '@palnadu/contracts';
import { useAuth } from '../context/auth-context';
import { apiClient } from '@palnadu/api-client';
import { CATALOGUE_TAB_ITEMS, NAV_ITEMS } from '../components/admin-nav-items';
import { QuotationCommercialSummary } from '../components/admin/quotation-commercial-summary';
import { ActiveShopCard, StorefrontReadinessCard } from '../components/admin/dashboard-shop-cards';

interface QuickLinkItem {
  label: string;
  href: string;
  hint: string;
  allowedPermissions: readonly string[];
}

const QUICK_LINK_HINTS: Record<string, string> = {
  '/admin/quotations': 'Review requests and send estimates',
  '/admin/products': 'Manage products, specs, and pricing',
  '/admin/categories': 'Organize categories and custom fields',
  '/admin/brands': 'Manage manufacturer brands',
};

function buildQuickLinks(): QuickLinkItem[] {
  const navQuotation = NAV_ITEMS.find((item) => item.href === '/admin/quotations');
  const catalogueItems = CATALOGUE_TAB_ITEMS.filter((tab) =>
    ['/admin/products', '/admin/categories', '/admin/brands'].includes(tab.href),
  );
  const sources = [
    ...(navQuotation
      ? [
          {
            label: navQuotation.name,
            href: navQuotation.href,
            allowedPermissions:
              navQuotation.allowedPermissions ?? PERMISSION_GROUPS.QUOTATIONS_READ,
          },
        ]
      : []),
    ...catalogueItems,
  ];
  return sources.map((item) => ({
    label: item.label,
    href: item.href,
    hint: QUICK_LINK_HINTS[item.href] ?? '',
    allowedPermissions: item.allowedPermissions,
  }));
}

const QUICK_LINKS = buildQuickLinks();

export default function AdminDashboardPage() {
  const { user, activeShop, hasAnyPermission } = useAuth();
  const isPlatformAdmin = user?.accountType === 'platform_admin';
  const [systemStatus, setSystemStatus] = useState<'checking' | 'healthy' | 'unhealthy'>(
    'checking',
  );

  useEffect(() => {
    if (!isPlatformAdmin) return;
    let isMounted = true;
    apiClient
      .getReadiness()
      .then(() => {
        if (isMounted) setSystemStatus('healthy');
      })
      .catch(() => {
        if (isMounted) setSystemStatus('unhealthy');
      });

    return () => {
      isMounted = false;
    };
  }, [isPlatformAdmin]);

  const canManageCatalogue = hasAnyPermission(PERMISSION_GROUPS.CATALOGUE_MANAGE);
  const canReadQuotations = hasAnyPermission(PERMISSION_GROUPS.QUOTATIONS_READ);
  const visibleQuickLinks = QUICK_LINKS.filter((item) => hasAnyPermission(item.allowedPermissions));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-bold text-2xl text-slate-900 tracking-tight">
            {isPlatformAdmin ? 'Platform Overview' : 'Overview'}
          </h1>
          <p className="mt-0.5 text-xs text-slate-600">
            Manage your storefront, catalogue, and customer quotations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isPlatformAdmin && (
            <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  systemStatus === 'healthy'
                    ? 'bg-emerald-500'
                    : systemStatus === 'unhealthy'
                      ? 'bg-red-500'
                      : 'bg-amber-500 animate-pulse'
                }`}
                aria-hidden="true"
              />
              <span className="font-medium text-xs text-slate-600 capitalize">
                API {systemStatus}
              </span>
            </div>
          )}
          {canManageCatalogue && (
            <Link
              href="/admin/products/new"
              className="touch-target inline-flex items-center justify-center rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              + New Product
            </Link>
          )}
        </div>
      </div>

      {activeShop && (
        <div className="space-y-3">
          <ActiveShopCard activeShop={activeShop} />
          <StorefrontReadinessCard activeShop={activeShop} />
        </div>
      )}

      {canReadQuotations && <QuotationCommercialSummary />}

      {visibleQuickLinks.length > 0 && (
        <section aria-labelledby="quick-links-heading" className="space-y-3">
          <h2 id="quick-links-heading" className="font-semibold text-base text-slate-900">
            Quick Links
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {visibleQuickLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="touch-target flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50/20"
              >
                <div>
                  <div className="font-semibold text-sm text-slate-900">{item.label}</div>
                  <p className="mt-1 text-xs text-slate-500">{item.hint}</p>
                </div>
                <span className="mt-3 text-xs font-semibold text-emerald-700">Open &rarr;</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
