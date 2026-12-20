import React from 'react';
import type { HttpErrorStatus } from '@palnadu/contracts';
import { ErrorActionRow, HTTP_ERROR_ACCENT_MAP, resolveHttpBadgeTone } from './http-error-actions';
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

function buildHttpErrorViewModel(props: HttpErrorPageProps) {
  const variant = props.variant ?? 'storefront';
  const resolved = props.status
    ? { descriptor: HTTP_ERROR_CATALOG[props.status] }
    : resolveHttpErrorMeta(props.error);
  const { descriptor } = resolved;
  const accent = HTTP_ERROR_ACCENT_MAP[variant];
  const hint =
    resolved.retryAfterSeconds !== undefined
      ? `Please wait approximately ${resolved.retryAfterSeconds}s before retrying.`
      : descriptor.recoveryHint;

  return {
    descriptor,
    accent,
    badgeTone: resolveHttpBadgeTone(descriptor.status, accent.badge),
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

  const card = (
    <div className="w-full max-w-md space-y-4 rounded-xl border border-line bg-surface-card p-6 shadow-sm sm:p-8">
      <div
        className={`mx-auto inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider ${vm.badgeTone}`}
      >
        {vm.descriptor.eyebrow}
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        {props.title ?? vm.descriptor.title}
      </h1>
      <p className="text-sm leading-relaxed text-ink-muted">
        {props.message ?? vm.descriptor.description}
      </p>
      <p className="text-xs text-ink-muted">{vm.hint}</p>
      {vm.effectiveRequestId && (
        <p className="font-mono text-[11px] text-ink-muted">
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
  );

  if (props.embedded) {
    return (
      <div className="flex w-full items-center justify-center px-4 py-12 text-center">{card}</div>
    );
  }

  return (
    <div className="min-h-screen bg-surface">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <main
        id="main-content"
        tabIndex={-1}
        className="flex min-h-screen items-center justify-center px-4 py-16 text-center focus:outline-none"
      >
        {card}
      </main>
    </div>
  );
}
