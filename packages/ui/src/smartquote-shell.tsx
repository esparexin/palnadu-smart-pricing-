'use client';

import React, { useState } from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { SmartQuoteBrandMark } from './smartquote-brand-mark';
import { PRIMARY_NAV_LINKS, type SmartQuoteNavLink } from './smartquote-content';
import { SmartQuoteFooter } from './smartquote-footer';
import { isSmartQuoteLinkActive, SmartQuoteMobileNav } from './smartquote-shell-parts';

export type { SmartQuoteNavLink };
export { SmartQuoteFooter };

export interface SmartQuoteShellProps {
  children: React.ReactNode;
  loginHref?: string;
  registerHref?: string;
  currentPath?: string;
}

export function SmartQuoteHeader({
  loginHref = '/login',
  registerHref = '/register',
  currentPath,
}: Omit<SmartQuoteShellProps, 'children'>) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="sq-header-scroll sticky top-0 z-40 border-b border-line bg-surface-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <a
            href="/"
            className="inline-flex min-h-[44px] min-w-0 items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
            aria-label={SMARTQUOTE_BRAND.fullTitle}
          >
            <SmartQuoteBrandMark />
          </a>

          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
            {PRIMARY_NAV_LINKS.map((item) => {
              const active = isSmartQuoteLinkActive(item.href, currentPath);
              return (
                <a
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex min-h-[44px] items-center border-b-2 px-1 text-sm transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
                    active
                      ? 'border-accent font-semibold text-accent'
                      : 'border-transparent font-medium text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <a
              href={loginHref}
              className="sq-press hidden touch-target rounded-md border border-line-strong bg-surface-card px-3.5 py-2 text-sm font-semibold text-ink hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:inline-flex"
            >
              Sign In
            </a>
            <a
              href={registerHref}
              className="sq-press hidden touch-target rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:inline-flex"
            >
              Register
            </a>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-label="Open navigation menu"
              className="touch-target rounded-md border border-line bg-surface-card text-ink hover:bg-surface focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:hidden"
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

      <SmartQuoteMobileNav
        open={menuOpen}
        currentPath={currentPath}
        loginHref={loginHref}
        registerHref={registerHref}
        onClose={() => setMenuOpen(false)}
      />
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
    <div className="sq-platform flex min-h-screen flex-col bg-surface text-ink">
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
