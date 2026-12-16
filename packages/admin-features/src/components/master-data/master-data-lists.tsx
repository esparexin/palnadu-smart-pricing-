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
    return <p className="text-slate-500 text-sm">No shared shop definitions awaiting review.</p>;
  }
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={`${item.entityType}-${item.id}`}
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4"
        >
          <div>
            <p className="font-semibold text-slate-900 text-sm">{item.name}</p>
            <p className="font-mono text-slate-500 text-xs">
              {item.entityType} · {item.slug}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onReview(item, 'promote_global')}
              className="touch-target rounded-md bg-emerald-700 px-3 py-1.5 font-medium text-white text-xs"
            >
              Promote Global
            </button>
            <button
              type="button"
              onClick={() => onReview(item, 'reject')}
              className="touch-target rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-700 text-xs"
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
  onShare,
}: {
  rows: MasterDataListRow[];
  canManage: boolean;
  onShare: (entityType: MasterDataEntityType, id: string) => void;
}) {
  return (
    <div className="space-y-2">
      {rows.map((row) => (
        <div
          key={row.id}
          className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3.5"
        >
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900 text-sm">{row.title}</p>
            <p className="truncate font-mono text-slate-500 text-xs">
              {row.scope} · {row.sub}
            </p>
          </div>
          {canManage && row.scope === 'shop' && row.vis === 'private' && (
            <button
              type="button"
              onClick={() => onShare(row.type, row.id)}
              className="touch-target shrink-0 font-medium text-emerald-700 text-xs"
            >
              Share
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
