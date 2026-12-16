import React from 'react';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';

export interface SmartQuoteBrandMarkProps {
  compact?: boolean;
  tone?: 'light' | 'dark';
}

export function SmartQuoteBrandMark({ compact = false, tone = 'light' }: SmartQuoteBrandMarkProps) {
  const titleColor = tone === 'dark' ? 'text-white' : 'text-slate-900';
  const subColor = tone === 'dark' ? 'text-emerald-300' : 'text-emerald-700';

  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-700 font-bold text-sm text-white shadow-sm"
      >
        {SMARTQUOTE_BRAND.shortMark}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className={`truncate font-bold text-base tracking-tight ${titleColor}`}>
          {SMARTQUOTE_BRAND.name}
        </span>
        {!compact && (
          <span className={`truncate font-medium text-[11px] ${subColor}`}>
            Powered by {SMARTQUOTE_BRAND.poweredBy}
          </span>
        )}
      </span>
    </span>
  );
}
