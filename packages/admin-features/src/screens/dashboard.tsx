'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { PERMISSION_GROUPS } from '@palnadu/contracts';
import { useAuth } from '../context/auth-context';
import { apiClient } from '@palnadu/api-client';
import { CATALOGUE_TAB_ITEMS, NAV_ITEMS } from '../components/admin-nav-items';
import { QuotationCommercialSummary } from '../components/admin/quotation-commercial-summary';
import {
  ActiveShopCard,
  isStorefrontSetupComplete,
  StorefrontReadinessCard,
} from '../components/admin/dashboard-shop-cards';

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

function ApiReadinessPill({ status }: { status: 'checking' | 'healthy' | 'unhealthy' }) {
  const dotClass =
    status === 'healthy'
      ? 'bg-emerald-500'
      : status === 'unhealthy'
        ? 'bg-red-500'
        : 'bg-amber-500 animate-pulse';
  return (
    <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5">
      <span className={`h-2 w-2 rounded-full ${dotClass}`} aria-hidden="true" />
      <span className="font-medium text-xs text-slate-600 capitalize">API {status}</span>
    </div>
  );
}

function DashboardQuickLinks({ links, fullWidth }: { links: QuickLinkItem[]; fullWidth: boolean }) {
  return (
    <section
      aria-labelledby="quick-links-heading"
      className={`space-y-3 ${fullWidth ? 'lg:col-span-12' : 'lg:col-span-5'}`}
    >
      <div>
        <h2 id="quick-links-heading" className="font-semibold text-base text-slate-900">
          Quick Links
        </h2>
        <p className="text-xs text-slate-500">Jump straight to daily tasks.</p>
      </div>
      <div className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${fullWidth ? 'lg:grid-cols-4' : ''}`}>
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-[44px] flex-col items-start justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50/20"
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
  );
}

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
  const showReadiness = Boolean(activeShop && !isStorefrontSetupComplete(activeShop));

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
          {isPlatformAdmin && <ApiReadinessPill status={systemStatus} />}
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
        <div
          className={`grid grid-cols-1 gap-3 ${showReadiness ? 'lg:grid-cols-2 lg:items-stretch' : ''}`}
        >
          <ActiveShopCard activeShop={activeShop} />
          <StorefrontReadinessCard activeShop={activeShop} />
        </div>
      )}

      {(canReadQuotations || visibleQuickLinks.length > 0) && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {canReadQuotations && (
            <div className={visibleQuickLinks.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'}>
              <QuotationCommercialSummary />
            </div>
          )}

          {visibleQuickLinks.length > 0 && (
            <DashboardQuickLinks links={visibleQuickLinks} fullWidth={!canReadQuotations} />
          )}
        </div>
      )}
    </div>
  );
}
