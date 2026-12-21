'use client';

import React from 'react';
import type { CategoryTreeRow } from '../../lib/category-hierarchy';
import { CategoryActionButtons, type CategoryRowActions } from './category-action-buttons';

export { CategoryActionButtons, type CategoryRowActions };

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
  const isArchived = c.status === 'archived';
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
                checked={enabledSet.has(c.id)}
                onChange={() => onToggleEnabled(c)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              Visible
            </label>
          )}
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
            {c.scope === 'global' ? 'Global' : 'Shop'}
          </span>
        </div>
      </div>

      {canManage && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2 text-xs">
          <CategoryActionButtons
            category={c}
            variant="mobile"
            canManage={canManage}
            isSuperAdmin={isSuperAdmin}
            onSubcategory={onSubcategory}
            onFields={onFields}
            onEdit={onEdit}
            onArchiveToggle={onArchiveToggle}
            onDelete={onDelete}
          />
        </div>
      )}
    </div>
  );
}
