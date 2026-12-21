import React from 'react';
import { CardsSkeleton, DetailSkeleton, TableSkeleton } from './skeleton';

export interface LoadingStateProps {
  label?: string;
  description?: string;
  variant?: 'spinner' | 'table' | 'cards' | 'detail';
}

export function LoadingState({
  label = 'Loading...',
  description,
  variant = 'spinner',
}: LoadingStateProps) {
  if (variant === 'table') return <TableSkeleton label={label} />;
  if (variant === 'cards') return <CardsSkeleton label={label} />;
  if (variant === 'detail') return <DetailSkeleton label={label} />;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[180px] flex-col items-center justify-center p-8 text-center"
    >
      <div
        className="h-7 w-7 animate-spin motion-reduce:animate-none rounded-full border-2 border-line border-t-accent"
        aria-hidden="true"
      />
      <span className="mt-3 font-medium text-sm text-ink">{label}</span>
      {description && <p className="mt-1 text-xs text-ink-muted">{description}</p>}
    </div>
  );
}
