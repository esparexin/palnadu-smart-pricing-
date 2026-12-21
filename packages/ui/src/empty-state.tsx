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
    <div className="flex min-h-[200px] flex-col items-center justify-center rounded-lg border border-line bg-surface-card p-6 text-center sm:p-8">
      <Heading className="font-semibold text-base text-ink">{title}</Heading>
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
