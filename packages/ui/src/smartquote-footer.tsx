import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { SmartQuoteBrandMark } from './smartquote-brand-mark';

export function SmartQuoteFooter({
  loginHref = '/login',
  registerHref = '/register',
}: {
  loginHref?: string;
  registerHref?: string;
}) {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <SmartQuoteBrandMark tone="dark" />
            <p className="text-sm text-slate-400 leading-relaxed">{SMARTQUOTE_BRAND.description}</p>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/#features" className="hover:text-white">
                  Features &amp; Workflow
                </a>
              </li>
              <li>
                <a href="/#comparison" className="hover:text-white">
                  Before vs. After SmartQuote
                </a>
              </li>
              <li>
                <a href="/storefronts" className="hover:text-white">
                  Browse Live Storefronts
                </a>
              </li>
              <li>
                <a href="/#faq" className="hover:text-white">
                  FAQs
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">Company</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/about" className="hover:text-white">
                  About Us
                </a>
              </li>
              <li>
                <a href="/support" className="hover:text-white">
                  Support &amp; Getting Started
                </a>
              </li>
              <li>
                <a href="/contact" className="hover:text-white">
                  Contact Us
                </a>
              </li>
              <li>
                <a href={loginHref} className="hover:text-white">
                  Sign In
                </a>
              </li>
              <li>
                <a href={registerHref} className="hover:text-white">
                  Register Your Shop
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase">Legal</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/privacy" className="hover:text-white">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" className="hover:text-white">
                  Terms &amp; Conditions
                </a>
              </li>
            </ul>
            <p className="mt-4 text-xs text-slate-400">Support: {SMARTQUOTE_BRAND.supportEmail}</p>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 text-center text-xs text-slate-400">
          &copy; {new Date().getFullYear()} {SMARTQUOTE_BRAND.fullTitle}. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
