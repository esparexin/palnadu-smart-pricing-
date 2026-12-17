'use client';

import React from 'react';
import type {
  MasterDataEntityType,
  MasterDataScope,
  MasterDataVisibility,
  PendingShareItemDto,
} from '@palnadu/contracts';

export interface MasterDataListRow {
  id: string;
  title: string;
  sub: string;
  scope: MasterDataScope;
  vis: MasterDataVisibility;
  type: MasterDataEntityType;
}

export function PendingReviewList({
  items,
  onReview,
}: {
  items: PendingShareItemDto[];
  onReview: (item: PendingShareItemDto, action: 'promote_global' | 'reject') => void;
}) {
  if (items.length === 0) {
    return <p className="text-sm text-slate-500">No shared shop definitions awaiting review.</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={`${item.entityType}-${item.id}`}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900">{item.name}</p>
            <p className="font-mono text-xs text-slate-500">
              {item.entityType} · {item.slug}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onReview(item, 'promote_global')}
              className="touch-target rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white"
            >
              Promote Global
            </button>
            <button
              type="button"
              onClick={() => onReview(item, 'reject')}
              className="touch-target rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

export function MasterDataRowList({
  rows,
  canManage,
  onEdit,
  onDelete,
  onShare,
}: {
  rows: MasterDataListRow[];
  canManage: boolean;
  onEdit?: (id: string) => void;
  onDelete?: (row: MasterDataListRow) => void;
  onShare: (entityType: MasterDataEntityType, id: string) => void;
}) {
  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div
          key={row.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5"
        >
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{row.title}</p>
            <p className="truncate text-xs text-slate-500">
              <span className="capitalize">{row.scope}</span> · {row.sub}
            </p>
          </div>
          {canManage && row.scope === 'shop' && (
            <div className="flex shrink-0 items-center gap-1.5">
              {row.vis === 'private' && (
                <button
                  type="button"
                  onClick={() => onShare(row.type, row.id)}
                  className="touch-target rounded px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  Share
                </button>
              )}
              {onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(row.id)}
                  className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Edit
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(row)}
                  className="touch-target rounded px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
