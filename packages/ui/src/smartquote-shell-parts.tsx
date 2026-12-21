'use client';

import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { MobileNavDrawer } from './mobile-nav-drawer';
import { PRIMARY_NAV_LINKS } from './smartquote-content';

export function isSmartQuoteLinkActive(href: string, currentPath?: string): boolean {
  if (currentPath === undefined) return false;
  return href === '/' ? currentPath === '/' : currentPath.startsWith(href);
}

export function SmartQuoteMobileNav({
  open,
  currentPath,
  loginHref,
  registerHref,
  onClose,
}: {
  open: boolean;
  currentPath?: string;
  loginHref: string;
  registerHref: string;
  onClose: () => void;
}) {
  return (
    <MobileNavDrawer open={open} title={SMARTQUOTE_BRAND.name} onClose={onClose}>
      <nav aria-label="Mobile" className="flex flex-col gap-1">
        {PRIMARY_NAV_LINKS.map((item) => {
          const active = isSmartQuoteLinkActive(item.href, currentPath);
          return (
            <a
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              onClick={onClose}
              className={`flex min-h-[44px] items-center rounded-md px-3 py-2 text-sm transition ${
                active
                  ? 'bg-accent-soft font-semibold text-accent'
                  : 'font-medium text-ink hover:bg-surface'
              }`}
            >
              {item.label}
            </a>
          );
        })}
        <hr className="my-2 border-line" />
        <div className="flex flex-col gap-2 pt-1 lg:hidden">
          <a
            href={loginHref}
            onClick={onClose}
            className="touch-target w-full rounded-md border border-line-strong bg-surface-card px-4 py-2 text-sm font-semibold text-ink hover:bg-surface"
          >
            Sign In
          </a>
          <a
            href={registerHref}
            onClick={onClose}
            className="touch-target w-full rounded-md bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            Register Your Shop
          </a>
        </div>
      </nav>
    </MobileNavDrawer>
  );
}
