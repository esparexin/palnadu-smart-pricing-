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
  headingLevel?: 'h2' | 'h3';
  action?: EmptyStateAction;
  secondaryAction?: EmptyStateAction;
  children?: React.ReactNode;
}

function ActionButton({ action, primary }: { action: EmptyStateAction; primary: boolean }) {
  const primaryTone = 'bg-accent text-white hover:bg-accent-hover focus-visible:ring-accent-focus';
  const secondaryTone =
    'border border-line bg-surface-card text-ink hover:bg-surface focus-visible:ring-accent-focus';
  const className = `touch-target inline-flex items-center justify-center rounded-lg px-4 py-2 font-medium text-sm focus:outline-none focus-visible:ring-2 ${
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
  variant: _variant = 'emerald',
  headingLevel = 'h2',
  action,
  secondaryAction,
  children,
}: EmptyStateProps) {
  const Heading = headingLevel;
  return (
    <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface-card p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface text-ink-muted">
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
      <Heading className="mt-3 font-semibold text-ink text-base">{title}</Heading>
      <p className="mt-1 max-w-sm text-sm text-ink-muted">{description}</p>
      {(action || secondaryAction || children) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {action && <ActionButton action={action} primary />}
          {secondaryAction && <ActionButton action={secondaryAction} primary={false} />}
          {children}
        </div>
      )}
    </div>
  );
}
