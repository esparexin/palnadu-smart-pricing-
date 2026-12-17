'use client';

import React, { useEffect, useRef, useState } from 'react';
import { InlineAlert } from './inline-alert';

export function ConnectivityBanner() {
  const [status, setStatus] = useState<'online' | 'offline' | 'reconnected'>('online');
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncInitial = () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        wasOfflineRef.current = true;
        setStatus('offline');
      }
    };
    syncInitial();

    let timer: ReturnType<typeof setTimeout> | null = null;

    const handleOffline = () => {
      if (timer) clearTimeout(timer);
      wasOfflineRef.current = true;
      setStatus('offline');
    };

    const handleOnline = () => {
      if (!wasOfflineRef.current) return;
      wasOfflineRef.current = false;
      setStatus('reconnected');
      timer = setTimeout(() => setStatus('online'), 4000);
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  if (status === 'online') {
    return null;
  }

  return (
    <div className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur">
      <div className="mx-auto max-w-7xl">
        {status === 'offline' ? (
          <InlineAlert
            tone="warning"
            title="You are offline"
            message="Network connectivity was lost. Form submissions and live updates will resume when you reconnect."
          />
        ) : (
          <InlineAlert
            tone="success"
            message="Connection restored. You are back online."
            onDismiss={() => setStatus('online')}
          />
        )}
      </div>
    </div>
  );
}
