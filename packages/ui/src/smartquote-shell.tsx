'use client';

import React, { useState } from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { SmartQuoteBrandMark } from './smartquote-brand-mark';
import { SmartQuoteFooter } from './smartquote-footer';
import { SmartQuoteMobileDrawer } from './smartquote-mobile-drawer';

export interface SmartQuoteNavLink {
  label: string;
  href: string;
}

const PRIMARY_LINKS: readonly SmartQuoteNavLink[] = [
  { label: 'How It Works', href: '/#features' },
  { label: 'Before vs After', href: '/#comparison' },
  { label: 'Live Storefronts', href: '/storefronts' },
  { label: 'Support & FAQ', href: '/support' },
];

const MOBILE_DRAWER_LINKS: readonly SmartQuoteNavLink[] = [
  ...PRIMARY_LINKS,
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
];

export interface SmartQuoteShellProps {
  children: React.ReactNode;
  loginHref?: string;
  registerHref?: string;
}

export { SmartQuoteFooter };

export function SmartQuoteHeader({
  loginHref = '/login',
  registerHref = '/register',
}: Omit<SmartQuoteShellProps, 'children'>) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <a
          href="/"
          className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          aria-label={SMARTQUOTE_BRAND.fullTitle}
        >
          <SmartQuoteBrandMark />
        </a>

        <nav aria-label="Primary navigation" className="hidden items-center gap-5 lg:flex">
          {PRIMARY_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded px-1 py-2 text-sm font-medium text-slate-700 transition hover:text-emerald-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <a
            href={loginHref}
            className="touch-target rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            Sign In
          </a>
          <a
            href={registerHref}
            className="touch-target rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            Register Shop
          </a>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-expanded={menuOpen}
          aria-label="Open navigation menu"
          className="touch-target inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
        >
          <svg
            className="h-6 w-6"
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

      {menuOpen && (
        <SmartQuoteMobileDrawer
          links={MOBILE_DRAWER_LINKS}
          loginHref={loginHref}
          registerHref={registerHref}
          onClose={() => setMenuOpen(false)}
        />
      )}
    </header>
  );
}

export function SmartQuotePageShell({ children, loginHref, registerHref }: SmartQuoteShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <SmartQuoteHeader loginHref={loginHref} registerHref={registerHref} />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <SmartQuoteFooter loginHref={loginHref} registerHref={registerHref} />
    </div>
  );
}
