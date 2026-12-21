import React from 'react';

export interface ErrorStateProps {
  title?: string;
  message: string;
  requestId?: string;
  retry?: () => void;
  retryLabel?: string;
  action?: {
    label: string;
    href: string;
  };
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  requestId,
  retry,
  retryLabel = 'Try again',
  action,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex min-h-[180px] flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50/50 p-6 text-center sm:p-8"
    >
      <h3 className="font-semibold text-base text-red-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-red-700">{message}</p>
      {requestId && (
        <p className="mt-1 font-mono text-[11px] text-red-600/80">Reference ID: {requestId}</p>
      )}
      {(retry || action) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {retry && (
            <button
              type="button"
              onClick={retry}
              className="touch-target inline-flex items-center rounded-md border border-red-300 bg-white px-4 py-2 font-medium text-sm text-red-700 hover:bg-red-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              {retryLabel}
            </button>
          )}
          {action && (
            <a
              href={action.href}
              className="touch-target inline-flex items-center rounded-md bg-red-700 px-4 py-2 font-medium text-sm text-white hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              {action.label}
            </a>
          )}
        </div>
      )}
    </div>
  );
}
