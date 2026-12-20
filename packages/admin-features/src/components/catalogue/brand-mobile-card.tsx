'use client';

import React from 'react';
import { formatDateDisplay, type BrandResponse } from '@palnadu/contracts';
import { BrandLogo } from '@palnadu/ui/brand-logo';

export function BrandMobileCard({
  brand: b,
  canManage,
  showLogo,
  onEdit,
  onDelete,
}: {
  brand: BrandResponse;
  canManage: boolean;
  showLogo: boolean;
  onEdit: (b: BrandResponse) => void;
  onDelete: (b: BrandResponse) => void;
}) {
  const isEditable = canManage && b.scope !== 'global';
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            {isEditable ? (
              <button
                type="button"
                onClick={() => onEdit(b)}
                className="break-words text-left text-sm font-semibold text-slate-900 hover:text-emerald-700 focus:outline-none focus-visible:underline"
              >
                {b.name}
              </button>
            ) : (
              <div className="break-words text-sm font-semibold text-slate-900">{b.name}</div>
            )}
            {b.scope === 'global' && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
                Global
              </span>
            )}
          </div>
          <div className="break-all font-mono text-xs text-slate-500">{b.slug}</div>
        </div>
        {showLogo && (
          <BrandLogo
            slug={b.slug}
            name={b.name}
            className="h-6 w-auto max-w-[72px] object-contain"
            fallbackClassName="text-[10px] font-semibold text-slate-400"
          />
        )}
      </div>
      <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
        <span>{formatDateDisplay(b.createdAt)}</span>
        {isEditable && (
          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => onEdit(b)}
              className="touch-target rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => onDelete(b)}
              className="touch-target rounded-lg border border-red-200 px-3 py-1.5 font-medium text-red-600 hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
