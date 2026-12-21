'use client';

import React from 'react';
import type { CategoryResponse } from '@palnadu/contracts';
import type { CategoryTreeRow } from '../../lib/category-hierarchy';

export interface CategoryRowActions {
  canManage: boolean;
  isSuperAdmin: boolean;
  enabledSet: ReadonlySet<string>;
  onToggleExpand: (id: string) => void;
  onToggleEnabled: (cat: CategoryResponse) => void;
  onSubcategory: (cat: CategoryResponse, globalMode: boolean) => void;
  onFields: (cat: CategoryResponse) => void;
  onEdit: (cat: CategoryResponse) => void;
  onArchiveToggle: (cat: CategoryResponse) => void;
  onDelete: (cat: CategoryResponse) => void;
}

export function CategoryMobileCard({
  row: { category: c, depth, parentName, hasChildren, isExpanded },
  canManage,
  isSuperAdmin,
  enabledSet,
  onToggleExpand,
  onToggleEnabled,
  onSubcategory,
  onFields,
  onEdit,
  onArchiveToggle,
  onDelete,
}: { row: CategoryTreeRow } & CategoryRowActions) {
  const isGlobal = c.scope === 'global';
  const canMutate = canManage && (!isGlobal || isSuperAdmin);
  const isArchived = c.status === 'archived';
  const isEnabled = enabledSet.has(c.id);

  return (
    <div
      style={depth > 0 ? { marginLeft: `${Math.min(depth, 3) * 14}px` } : undefined}
      className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          {hasChildren && (
            <button
              type="button"
              onClick={() => onToggleExpand(c.id)}
              aria-label={isExpanded ? `Collapse ${c.name}` : `Expand ${c.name}`}
              className="touch-target rounded px-1.5 py-0.5 text-xs text-slate-600 hover:bg-slate-100"
            >
              {isExpanded ? '▾' : '▸'}
            </button>
          )}
          {c.imageUrl && (
            <img
              src={c.imageUrl}
              alt=""
              className="h-9 w-9 shrink-0 rounded-md border border-slate-200 object-cover"
            />
          )}
          <div className="min-w-0">
            <div className="break-words text-sm font-semibold text-slate-900">{c.name}</div>
            {parentName && <div className="text-xs text-slate-500">Under {parentName}</div>}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {!isArchived && canManage && (
            <label className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isEnabled}
                onChange={() => onToggleEnabled(c)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              Visible
            </label>
          )}
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
            {isGlobal ? 'Global' : 'Shop'}
          </span>
        </div>
      </div>

      {canManage && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2 text-xs">
          {!isArchived && (
            <button
              type="button"
              onClick={() => onSubcategory(c, isGlobal && isSuperAdmin)}
              className="touch-target rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
            >
              + Subcategory
            </button>
          )}
          {canMutate && (
            <>
              {!isArchived && (
                <button
                  type="button"
                  onClick={() => onFields(c)}
                  className="touch-target rounded-md border border-emerald-200 px-2.5 py-1 font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  Fields
                </button>
              )}
              <button
                type="button"
                onClick={() => onEdit(c)}
                className="touch-target rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onArchiveToggle(c)}
                className="touch-target rounded-md border border-amber-200 px-2.5 py-1 font-medium text-amber-800 hover:bg-amber-50"
              >
                {isArchived ? 'Restore' : 'Archive'}
              </button>
              <button
                type="button"
                onClick={() => onDelete(c)}
                className="touch-target rounded-md border border-red-200 px-2.5 py-1 font-medium text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
