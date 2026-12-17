'use client';

import React from 'react';
import { useNotification, type NotificationType } from './notification-context';

const COLOR_MAP: Record<
  NotificationType,
  { bg: string; border: string; text: string; icon: string; path: string }
> = {
  success: {
    bg: 'bg-emerald-50',
    border: 'border-emerald-500',
    text: 'text-emerald-900',
    icon: 'text-emerald-600',
    path: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  error: {
    bg: 'bg-red-50',
    border: 'border-red-500',
    text: 'text-red-900',
    icon: 'text-red-600',
    path: 'M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
  warning: {
    bg: 'bg-amber-50',
    border: 'border-amber-500',
    text: 'text-amber-950',
    icon: 'text-amber-600',
    path: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
  },
  info: {
    bg: 'bg-sky-50',
    border: 'border-sky-500',
    text: 'text-sky-900',
    icon: 'text-sky-600',
    path: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  },
};

export interface NotificationBannerProps {
  variant?: 'inline' | 'floating';
}

export const FLOATING_NOTIFICATION_CONTAINER_CLASS =
  'pointer-events-none fixed inset-x-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom,0px))] z-50 mx-auto flex max-w-sm flex-col gap-2 sm:inset-x-auto sm:top-20 sm:right-4 sm:bottom-auto sm:w-full';

export function NotificationBanner({ variant = 'inline' }: NotificationBannerProps) {
  const { notifications, dismiss, pauseDismiss, resumeDismiss } = useNotification();

  if (notifications.length === 0) {
    return null;
  }

  const containerClass =
    variant === 'floating' ? FLOATING_NOTIFICATION_CONTAINER_CLASS : 'mb-6 w-full space-y-2';

  return (
    <div role="region" aria-label="Notifications" className={containerClass}>
      {notifications.map((item) => {
        const style = COLOR_MAP[item.type];
        const isUrgent = item.type === 'error' || item.type === 'warning';

        return (
          <div
            key={item.id}
            role={isUrgent ? 'alert' : 'status'}
            aria-live={isUrgent ? 'assertive' : 'polite'}
            onMouseEnter={() => pauseDismiss(item.id)}
            onMouseLeave={() => resumeDismiss(item.id)}
            onFocusCapture={() => pauseDismiss(item.id)}
            onBlurCapture={() => resumeDismiss(item.id)}
            className={`pointer-events-auto flex items-start justify-between gap-3 rounded-lg border-l-4 p-4 shadow-md ${style.bg} ${style.border} ${style.text}`}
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
            <div className="min-w-0 flex-1">
              {item.title && <p className="font-semibold text-sm leading-5">{item.title}</p>}
              <p className="text-sm leading-5 break-words">{item.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="touch-target inline-flex items-center justify-center rounded p-1 text-slate-600 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              aria-label="Dismiss notification"
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
        );
      })}
    </div>
  );
}
