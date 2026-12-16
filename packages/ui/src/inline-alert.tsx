import React from 'react';

export type InlineAlertTone = 'success' | 'error' | 'warning' | 'info';

export interface InlineAlertProps {
  tone: InlineAlertTone;
  message: string;
  title?: string;
  requestId?: string;
  action?: { label: string; onClick: () => void };
  onDismiss?: () => void;
  className?: string;
}

const TONE_STYLES: Readonly<Record<InlineAlertTone, { box: string; icon: string; path: string }>> =
  {
    success: {
      box: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      icon: 'text-emerald-600',
      path: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
    },
    error: {
      box: 'border-red-200 bg-red-50 text-red-900',
      icon: 'text-red-600',
      path: 'M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    },
    warning: {
      box: 'border-amber-200 bg-amber-50 text-amber-950',
      icon: 'text-amber-600',
      path: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
    },
    info: {
      box: 'border-sky-200 bg-sky-50 text-sky-900',
      icon: 'text-sky-600',
      path: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    },
  };

export function InlineAlert({
  tone,
  message,
  title,
  requestId,
  action,
  onDismiss,
  className = '',
}: InlineAlertProps) {
  const style = TONE_STYLES[tone];
  const isUrgent = tone === 'error' || tone === 'warning';

  return (
    <div
      role={isUrgent ? 'alert' : 'status'}
      aria-live={isUrgent ? 'assertive' : 'polite'}
      className={`flex items-start gap-3 rounded-lg border p-3.5 text-sm ${style.box} ${className}`}
    >
      <svg
        className={`mt-0.5 h-5 w-5 shrink-0 ${style.icon}`}
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={style.path} />
      </svg>
      <div className="min-w-0 flex-1 space-y-1">
        {title && <p className="font-semibold leading-5">{title}</p>}
        <p className="leading-5">{message}</p>
        {requestId && <p className="font-mono text-[11px] opacity-75">Reference ID: {requestId}</p>}
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            className="touch-target mt-1 inline-flex items-center rounded-md border border-current/25 bg-white/80 px-3 py-1.5 text-xs font-semibold hover:bg-white"
          >
            {action.label}
          </button>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="touch-target -mr-1 -mt-1 inline-flex items-center justify-center rounded p-1 opacity-70 hover:opacity-100"
        >
          <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
