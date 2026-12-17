import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { SmartQuoteBrandMark } from './smartquote-brand-mark';
import { PRIMARY_NAV_LINKS } from './smartquote-content';

export function SmartQuoteFooter({ registerHref = '/register' }: { registerHref?: string }) {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <SmartQuoteBrandMark tone="dark" />
            <p className="text-xs text-slate-400">
              Support:{' '}
              <a href={`mailto:${SMARTQUOTE_BRAND.supportEmail}`} className="hover:text-white">
                {SMARTQUOTE_BRAND.supportEmail}
              </a>
            </p>
          </div>

          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            {PRIMARY_NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="inline-flex min-h-[44px] items-center hover:text-white"
              >
                {item.label}
              </a>
            ))}
            <a
              href={registerHref}
              className="inline-flex min-h-[44px] items-center hover:text-white"
            >
              Register
            </a>
          </nav>
        </div>

        <div className="flex flex-col gap-2 border-t border-slate-800 pt-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <span>
            &copy; {new Date().getFullYear()} {SMARTQUOTE_BRAND.fullTitle}. All rights reserved.
          </span>
          <div className="flex items-center gap-4">
            <a href="/privacy" className="inline-flex min-h-[44px] items-center hover:text-white">
              Privacy Policy
            </a>
            <a href="/terms" className="inline-flex min-h-[44px] items-center hover:text-white">
              Terms &amp; Conditions
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
