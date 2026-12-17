import React from 'react';
import type { HttpErrorStatus } from '@palnadu/contracts';
import { HTTP_ERROR_CATALOG, resolveHttpErrorMeta } from './http-error-catalog';

export interface HttpErrorPageProps {
  status?: HttpErrorStatus;
  error?: unknown;
  variant?: 'storefront' | 'admin';
  title?: string;
  message?: string;
  requestId?: string;
  homeHref?: string;
  homeLabel?: string;
  loginHref?: string;
  secondaryAction?: { label: string; href: string };
  onRetry?: () => void;
  embedded?: boolean;
}

const ACCENT_MAP = {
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

function resolveBadgeTone(status: HttpErrorStatus, defaultBadge: string): string {
  if (status >= 500 || status === 429) return 'bg-rose-50 text-rose-800 border-rose-200';
  if (WARNING_STATUSES.has(status)) return 'bg-amber-50 text-amber-900 border-amber-200';
  return defaultBadge;
}

function ErrorActionRow({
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
  accent: (typeof ACCENT_MAP)['storefront' | 'admin'];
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

function buildHttpErrorViewModel(props: HttpErrorPageProps) {
  const variant = props.variant ?? 'storefront';
  const resolved = props.status
    ? { descriptor: HTTP_ERROR_CATALOG[props.status] }
    : resolveHttpErrorMeta(props.error);
  const { descriptor } = resolved;
  const accent = ACCENT_MAP[variant];
  const hint =
    resolved.retryAfterSeconds !== undefined
      ? `Please wait approximately ${resolved.retryAfterSeconds}s before retrying.`
      : descriptor.recoveryHint;

  return {
    descriptor,
    accent,
    badgeTone: resolveBadgeTone(descriptor.status, accent.badge),
    hint,
    effectiveRequestId: props.requestId ?? resolved.requestId,
    homeHref: props.homeHref ?? (variant === 'admin' ? '/admin' : '/'),
    homeLabel:
      props.homeLabel ?? (variant === 'admin' ? 'Return to Dashboard' : 'Browse Catalogue'),
    loginHref: props.loginHref ?? '/login',
  };
}

export function HttpErrorPage(props: HttpErrorPageProps) {
  const vm = buildHttpErrorViewModel(props);

  return (
    <div
      className={
        props.embedded
          ? 'flex w-full items-center justify-center px-4 py-12 text-center'
          : 'flex min-h-screen items-center justify-center bg-slate-50 px-4 py-16 text-center'
      }
    >
      <div className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div
          className={`mx-auto inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider ${vm.badgeTone}`}
        >
          {vm.descriptor.eyebrow}
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {props.title ?? vm.descriptor.title}
        </h1>
        <p className="text-sm leading-relaxed text-slate-600">
          {props.message ?? vm.descriptor.description}
        </p>
        <p className="text-xs text-slate-500">{vm.hint}</p>
        {vm.effectiveRequestId && (
          <p className="font-mono text-[11px] text-slate-400">
            Reference ID: {vm.effectiveRequestId}
          </p>
        )}

        <ErrorActionRow
          canTriggerRetry={vm.descriptor.canRetry && Boolean(props.onRetry)}
          showLoginPrimary={vm.descriptor.primaryAction === 'login'}
          onRetry={props.onRetry}
          loginHref={vm.loginHref}
          homeHref={vm.homeHref}
          homeLabel={vm.homeLabel}
          secondaryAction={props.secondaryAction}
          accent={vm.accent}
        />
      </div>
    </div>
  );
}
