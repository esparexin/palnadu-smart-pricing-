'use client';

import type { NotifyOptions } from '@palnadu/ui/notification-helpers';

export function buildAbsolutePublicUrl(path: string, originOverride?: string | null): string {
  const configured =
    originOverride ??
    process.env.NEXT_PUBLIC_STOREFRONT_URL ??
    process.env.NEXT_PUBLIC_PUBLIC_APP_URL ??
    (typeof window !== 'undefined' ? window.location.origin : '');
  const base = configured.trim().replace(/\/+$/, '');
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

export async function copyPublicQuoteLink(
  path: string,
  notify: (options: NotifyOptions) => string,
  label = 'Link',
): Promise<boolean> {
  const url = buildAbsolutePublicUrl(path);
  try {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      throw new Error('Clipboard unavailable');
    }
    await navigator.clipboard.writeText(url);
    notify({ type: 'success', message: `${label} copied to clipboard.` });
    return true;
  } catch {
    notify({
      type: 'error',
      message: `Unable to copy automatically. URL: ${url}`,
    });
    return false;
  }
}
