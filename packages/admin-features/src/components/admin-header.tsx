'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { buildShopStorefrontPath } from '@palnadu/contracts';
import { useAuth } from '../context/auth-context';
import { useNotification } from '@palnadu/ui/notification-context';
import { buildStorefrontHref } from '../lib/quote-links';

export interface AdminHeaderProps {
  onMobileMenuToggle: () => void;
  isMobileMenuOpen: boolean;
}

function ShopSwitcher() {
  const { shops, activeShop, activeShopId, setActiveShopId } = useAuth();
  if (shops.length === 0) return null;

  const storefrontPath = activeShop ? buildShopStorefrontPath(activeShop.slug) : '/storefronts';

  return (
    <div className="flex items-center gap-2">
      {shops.length > 1 ? (
        <label className="flex items-center gap-1.5 text-xs text-slate-600">
          <span className="sr-only">Active shop</span>
          <select
            aria-label="Active shop"
            value={activeShopId ?? ''}
            onChange={(e) => setActiveShopId(e.target.value || null)}
            className="min-h-[38px] max-w-[160px] sm:max-w-[220px] rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-emerald-600 focus:outline-none"
          >
            {shops.map((shop) => (
              <option key={shop.id} value={shop.id}>
                {shop.name}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <span className="hidden md:inline-flex max-w-[180px] truncate rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
          {activeShop?.name}
        </span>
      )}
      <a
        href={buildStorefrontHref(storefrontPath)}
        className="hidden sm:inline-flex min-h-[36px] items-center rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
      >
        Storefront &rarr;
      </a>
    </div>
  );
}

export function AdminHeader({ onMobileMenuToggle, isMobileMenuOpen }: AdminHeaderProps) {
  const { user, logout } = useAuth();
  const { notify } = useNotification();
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      notify({ type: 'info', message: 'You have been logged out successfully.' });
      router.push('/login');
    } catch {
      notify({ type: 'error', message: 'Failed to complete logout. Please try again.' });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onMobileMenuToggle}
          aria-expanded={isMobileMenuOpen}
          aria-controls="mobile-sidebar"
          aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="touch-target inline-flex items-center justify-center rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800 lg:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            {isMobileMenuOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>

        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-700 text-white font-bold text-xs">
            SQ
          </div>
          <span className="truncate font-semibold text-slate-900 text-sm sm:text-base">
            SmartQuote — Powered by Palnadu.dev
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <ShopSwitcher />
        {user && (
          <div className="hidden lg:flex flex-col text-right">
            <span className="font-medium text-slate-900 text-sm leading-tight">{user.name}</span>
            <span className="text-xs text-slate-500 leading-tight">{user.email}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          aria-label="Log out"
          className="touch-target inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-sm text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-50"
        >
          {isLoggingOut ? (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" />
          ) : (
            <svg
              className="h-4 w-4 text-slate-500"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
              />
            </svg>
          )}
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
