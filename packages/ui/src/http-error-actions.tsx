import React from 'react';
import type { HttpErrorStatus } from '@palnadu/contracts';

export const HTTP_ERROR_ACCENT_MAP = {
  storefront: {
    badge: 'bg-blue-50 text-blue-700 border-blue-200',
    primaryBtn: 'bg-blue-600 hover:bg-blue-700 focus-visible:ring-blue-500',
    ring: 'focus-visible:ring-blue-500',
  },
  admin: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    primaryBtn: 'bg-emerald-700 hover:bg-emerald-800 focus-visible:ring-emerald-500',
    ring: 'focus-visible:ring-emerald-500',
  },
} as const;

const WARNING_STATUSES = new Set([401, 403, 409]);

export function resolveHttpBadgeTone(status: HttpErrorStatus, defaultBadge: string): string {
  if (status >= 500 || status === 429) return 'bg-rose-50 text-rose-800 border-rose-200';
  if (WARNING_STATUSES.has(status)) return 'bg-amber-50 text-amber-900 border-amber-200';
  return defaultBadge;
}

export function ErrorActionRow({
  canTriggerRetry,
  showLoginPrimary,
  onRetry,
  loginHref,
  homeHref,
  homeLabel,
  secondaryAction,
  accent,
}: {
  canTriggerRetry: boolean;
  showLoginPrimary: boolean;
  onRetry?: () => void;
  loginHref: string;
  homeHref: string;
  homeLabel: string;
  secondaryAction?: { label: string; href: string };
  accent: (typeof HTTP_ERROR_ACCENT_MAP)['storefront' | 'admin'];
}) {
  const secondaryClass = `touch-target inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 focus:outline-none focus-visible:ring-2 ${accent.ring}`;
  const primaryClass = `touch-target inline-flex items-center justify-center rounded-lg px-5 py-2.5 text-sm font-semibold text-white shadow-sm focus:outline-none focus-visible:ring-2 ${accent.primaryBtn}`;
  const hasPrimary = canTriggerRetry || showLoginPrimary;

  return (
    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
      {canTriggerRetry && (
        <button type="button" onClick={onRetry} className={primaryClass}>
          Try Again
        </button>
      )}
      {showLoginPrimary && (
        <a href={loginHref} className={primaryClass}>
          Sign In
        </a>
      )}
      <a href={homeHref} className={hasPrimary ? secondaryClass : primaryClass}>
        {homeLabel}
      </a>
      {secondaryAction && (
        <a href={secondaryAction.href} className={secondaryClass}>
          {secondaryAction.label}
        </a>
      )}
    </div>
  );
}
