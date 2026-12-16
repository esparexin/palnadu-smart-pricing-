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
      className="flex min-h-[200px] flex-col items-center justify-center p-8 text-center"
    >
      <div
        className="h-8 w-8 animate-spin motion-reduce:animate-none rounded-full border-4 border-slate-200 border-t-emerald-600"
        aria-hidden="true"
      />
      <span className="mt-3 font-medium text-sm text-slate-700">{label}</span>
      {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
    </div>
  );
}
