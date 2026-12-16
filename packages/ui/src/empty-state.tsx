import React from 'react';

export interface EmptyStateAction {
  label: string;
  onClick?: () => void;
  href?: string;
}

export interface EmptyStateProps {
  title: string;
  description: string;
  variant?: 'emerald' | 'blue';
  action?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
  children?: React.ReactNode;
}

function ActionButton({
  action,
  primary,
  variant,
}: {
  action: EmptyStateAction;
  primary: boolean;
  variant: 'emerald' | 'blue';
}) {
  const primaryTone =
    variant === 'blue'
      ? 'bg-blue-600 text-white hover:bg-blue-700 focus-visible:ring-blue-500'
      : 'bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-500';
  const secondaryTone =
    'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-slate-500';
  const className = `touch-target inline-flex items-center justify-center rounded-lg px-4 py-2 font-medium text-sm shadow-sm focus:outline-none focus-visible:ring-2 ${
    primary ? primaryTone : secondaryTone
  }`;

  if (action.href) {
    return (
      <a href={action.href} className={className}>
        {action.label}
      </a>
    );
  }
  return (
    <button type="button" onClick={action.onClick} className={className}>
      {action.label}
    </button>
  );
}

export function EmptyState({
  title,
  description,
  variant = 'emerald',
  action,
  secondaryAction,
  children,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <svg
          className="h-6 w-6"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
          />
        </svg>
      </div>
      <h3 className="mt-3 font-semibold text-slate-900 text-base">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      {(action || secondaryAction || children) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {action && <ActionButton action={action} primary variant={variant} />}
          {secondaryAction && (
            <ActionButton action={secondaryAction} primary={false} variant={variant} />
          )}
          {children}
        </div>
      )}
    </div>
  );
}
