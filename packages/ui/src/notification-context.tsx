'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  addNotification,
  DEFAULT_DURATIONS,
  removeNotification,
  type NotificationItem,
  type NotificationType,
  type NotifyOptions,
} from './notification-helpers';

export type { NotificationItem, NotificationType, NotifyOptions };
export { DEFAULT_DURATIONS };

export interface NotificationContextValue {
  notifications: NotificationItem[];
  notify: (options: NotifyOptions) => string;
  dismiss: (id: string) => void;
  pauseDismiss: (id: string) => void;
  resumeDismiss: (id: string) => void;
  clear: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const notificationsRef = useRef<NotificationItem[]>([]);
  notificationsRef.current = notifications;

  const clearTimer = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
  }, []);

  const dismiss = useCallback(
    (id: string) => {
      clearTimer(id);
      setNotifications((prev) => removeNotification(prev, id));
    },
    [clearTimer],
  );

  const scheduleDismiss = useCallback(
    (id: string, durationMs: number) => {
      clearTimer(id);
      if (durationMs <= 0) return;
      const timer = setTimeout(() => {
        dismiss(id);
      }, durationMs);
      timersRef.current.set(id, timer);
    },
    [clearTimer, dismiss],
  );

  const pauseDismiss = useCallback(
    (id: string) => {
      clearTimer(id);
    },
    [clearTimer],
  );

  const resumeDismiss = useCallback(
    (id: string) => {
      const item = notificationsRef.current.find((entry) => entry.id === id);
      if (item && item.durationMs > 0) {
        scheduleDismiss(id, item.durationMs);
      }
    },
    [scheduleDismiss],
  );

  const clear = useCallback(() => {
    for (const timer of timersRef.current.values()) {
      clearTimeout(timer);
    }
    timersRef.current.clear();
    setNotifications([]);
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const notify = useCallback(
    (options: NotifyOptions): string => {
      const generatedId = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
      const existing = notificationsRef.current.find(
        (item) => item.type === options.type && item.message === options.message,
      );
      if (existing) {
        return existing.id;
      }

      const duration = options.durationMs ?? DEFAULT_DURATIONS[options.type];
      setNotifications((prev) => addNotification(prev, options, generatedId));
      scheduleDismiss(generatedId, duration);
      return generatedId;
    },
    [scheduleDismiss],
  );

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      notify,
      dismiss,
      pauseDismiss,
      resumeDismiss,
      clear,
    }),
    [notifications, notify, dismiss, pauseDismiss, resumeDismiss, clear],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotification(): NotificationContextValue {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
}
