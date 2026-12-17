'use client';

import React, { useState } from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { MobileNavDrawer } from './mobile-nav-drawer';
import { SmartQuoteBrandMark } from './smartquote-brand-mark';
import { PRIMARY_NAV_LINKS, type SmartQuoteNavLink } from './smartquote-content';
import { SmartQuoteFooter } from './smartquote-footer';

export type { SmartQuoteNavLink };

const PRIMARY_LINKS = PRIMARY_NAV_LINKS;

export interface SmartQuoteShellProps {
  children: React.ReactNode;
  loginHref?: string;
  registerHref?: string;
  currentPath?: string;
}

export { SmartQuoteFooter };

function isLinkActive(href: string, currentPath?: string): boolean {
  if (currentPath === undefined) return false;
  return href === '/' ? currentPath === '/' : currentPath.startsWith(href);
}

export function SmartQuoteHeader({
  loginHref = '/login',
  registerHref = '/register',
  currentPath,
}: Omit<SmartQuoteShellProps, 'children'>) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2 sm:px-6 lg:px-8">
          <a
            href="/"
            className="inline-flex min-h-[44px] items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            aria-label={SMARTQUOTE_BRAND.fullTitle}
          >
            <SmartQuoteBrandMark />
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-5 lg:flex">
            {PRIMARY_LINKS.map((item) => {
              const active = isLinkActive(item.href, currentPath);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] items-center border-b-2 px-1 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                    active
                      ? 'border-emerald-700 font-semibold text-emerald-800'
                      : 'border-transparent font-medium text-slate-700 hover:text-emerald-700'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={loginHref}
              className="touch-target rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:text-sm"
            >
              Sign In
            </a>
            <a
              href={registerHref}
              className="hidden touch-target rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 sm:inline-flex"
            >
              Register
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-label="Open navigation menu"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 lg:hidden"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <MobileNavDrawer
        open={menuOpen}
        title={SMARTQUOTE_BRAND.name}
        onClose={() => setMenuOpen(false)}
      >
        <nav aria-label="Mobile" className="flex flex-col gap-1">
          {PRIMARY_LINKS.map((item) => {
            const active = isLinkActive(item.href, currentPath);
            return (
              <a
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={`flex min-h-[44px] items-center rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-emerald-50 font-semibold text-emerald-800'
                    : 'text-slate-800 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </a>
            );
          })}
          <hr className="my-2 border-slate-200" />
          <a
            href={registerHref}
            onClick={() => setMenuOpen(false)}
            className="touch-target w-full justify-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            Register Your Shop
          </a>
        </nav>
      </MobileNavDrawer>
    </>
  );
}

export function SmartQuotePageShell({
  children,
  loginHref,
  registerHref,
  currentPath,
}: SmartQuoteShellProps) {
  return (
    <div className="sq-platform flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <SmartQuoteHeader
        loginHref={loginHref}
        registerHref={registerHref}
        currentPath={currentPath}
      />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SmartQuoteFooter registerHref={registerHref} />
    </div>
  );
}
