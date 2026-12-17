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
    <span className="inline-flex min-w-0 items-center gap-2">
      <span
        aria-hidden="true"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-700 text-xs font-bold text-white"
      >
        {SMARTQUOTE_BRAND.shortMark}
      </span>
      <span className="flex min-w-0 flex-col leading-tight">
        <span className={`truncate text-base font-bold tracking-tight ${titleColor}`}>
          {SMARTQUOTE_BRAND.name}
        </span>
        {!compact && (
          <span className={`hidden truncate text-[11px] font-medium sm:block ${subColor}`}>
            by {SMARTQUOTE_BRAND.poweredBy}
          </span>
        )}
      </span>
    </span>
  );
}
