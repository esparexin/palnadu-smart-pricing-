import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { SmartQuoteBrandMark } from './smartquote-brand-mark';
import { PRIMARY_NAV_LINKS } from './smartquote-content';

const COMPANY_FOOTER_HREFS = new Set(['/', '/about', '/contact', '/support']);

export function SmartQuoteFooter({ registerHref = '/register' }: { registerHref?: string }) {
  const companyLinks = PRIMARY_NAV_LINKS.filter((item) => COMPANY_FOOTER_HREFS.has(item.href));
  const storefrontLinks = PRIMARY_NAV_LINKS.filter((item) => !COMPANY_FOOTER_HREFS.has(item.href));

  return (
    <footer className="border-t border-slate-800 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <SmartQuoteBrandMark tone="dark" />
            <p className="text-xs text-slate-400">
              Support:{' '}
              <a
                href={`mailto:${SMARTQUOTE_BRAND.supportEmail}`}
                className="inline-flex min-h-[44px] items-center hover:text-white"
              >
                {SMARTQUOTE_BRAND.supportEmail}
              </a>
            </p>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm sm:gap-x-12">
            <div className="flex flex-col">
              <span className="pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                SmartQuote
              </span>
              {companyLinks.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="inline-flex min-h-[44px] items-center hover:text-white"
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="flex flex-col">
              <span className="pb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Shops &amp; Legal
              </span>
              {storefrontLinks.map((item) => (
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
                className="inline-flex min-h-[44px] items-center font-medium text-emerald-300 hover:text-white"
              >
                Register
              </a>
              <a href="/privacy" className="inline-flex min-h-[44px] items-center hover:text-white">
                Privacy Policy
              </a>
              <a href="/terms" className="inline-flex min-h-[44px] items-center hover:text-white">
                Terms &amp; Conditions
              </a>
            </div>
          </nav>
        </div>

        <div className="border-t border-slate-800 pt-4 text-xs text-slate-400">
          &copy; {new Date().getFullYear()} {SMARTQUOTE_BRAND.fullTitle}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
