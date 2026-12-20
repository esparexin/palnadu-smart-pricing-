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
  registerHref,
  onClose,
}: {
  open: boolean;
  currentPath?: string;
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
          onClick={onClose}
          className="touch-target w-full justify-center rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Register Your Shop
        </a>
      </nav>
    </MobileNavDrawer>
  );
}
