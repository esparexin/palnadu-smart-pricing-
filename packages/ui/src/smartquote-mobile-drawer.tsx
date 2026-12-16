import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import { WorkflowDialog } from './workflow-dialog';
import type { SmartQuoteNavLink } from './smartquote-shell';

export function SmartQuoteMobileDrawer({
  links,
  loginHref,
  registerHref,
  onClose,
}: {
  links: readonly SmartQuoteNavLink[];
  loginHref: string;
  registerHref: string;
  onClose: () => void;
}) {
  return (
    <WorkflowDialog title={SMARTQUOTE_BRAND.fullTitle} fullScreen onClose={onClose}>
      <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5 pt-2">
        {links.map((item) => (
          <a
            key={item.href}
            href={item.href}
            onClick={onClose}
            className="flex min-h-[44px] items-center rounded-lg px-3 py-2 text-base font-medium text-slate-800 hover:bg-slate-100"
          >
            {item.label}
          </a>
        ))}
        <hr className="my-3 border-slate-200" />
        <a
          href={loginHref}
          onClick={onClose}
          className="touch-target w-full justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          Sign In
        </a>
        <a
          href={registerHref}
          onClick={onClose}
          className="touch-target mt-2 w-full justify-center rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Register Shop
        </a>
      </nav>
    </WorkflowDialog>
  );
}
