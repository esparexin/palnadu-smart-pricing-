'use client';

import React from 'react';
import { formatDateDisplay, type BrandResponse } from '@palnadu/contracts';
import { BrandLogo } from '@palnadu/ui/brand-logo';
import { BrandMobileCard } from './brand-mobile-card';

export { BrandMobileCard };

export function BrandTableRow({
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
    <tr
      onClick={isEditable ? () => onEdit(b) : undefined}
      className={isEditable ? 'cursor-pointer transition hover:bg-slate-50/70' : undefined}
    >
      {showLogo && (
        <td className="px-6 py-3">
          <div className="flex h-8 w-24 items-center justify-center rounded border border-slate-100 bg-slate-50/50 p-1">
            <BrandLogo
              slug={b.slug}
              name={b.name}
              className="h-6 w-auto max-w-[80px] object-contain"
              fallbackClassName="text-[10px] font-semibold text-ink-muted"
            />
          </div>
        </td>
      )}
      <td className="break-words px-6 py-4 font-semibold text-slate-900">
        <div className="flex items-center gap-2">
          {isEditable ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(b);
              }}
              className="text-left hover:text-emerald-700 focus:outline-none focus-visible:underline"
            >
              {b.name}
            </button>
          ) : (
            <span>{b.name}</span>
          )}
          {b.scope === 'global' && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-normal text-slate-600">
              Global
            </span>
          )}
        </div>
      </td>
      <td className="break-all px-6 py-4 font-mono text-xs text-slate-500">{b.slug}</td>
      <td className="whitespace-nowrap px-6 py-4 text-xs text-slate-500">
        {formatDateDisplay(b.createdAt)}
      </td>
      {canManage && (
        <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
          {isEditable && (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(b);
                }}
                className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(b);
                }}
                className="touch-target rounded px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          )}
        </td>
      )}
    </tr>
  );
}
