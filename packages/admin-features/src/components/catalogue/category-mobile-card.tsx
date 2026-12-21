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

export function CategoryActionButtons({
  category: c,
  variant = 'mobile',
  canManage,
  isSuperAdmin,
  onSubcategory,
  onFields,
  onEdit,
  onArchiveToggle,
  onDelete,
}: {
  category: CategoryResponse;
  variant?: 'mobile' | 'table';
  canManage: boolean;
  isSuperAdmin: boolean;
  onSubcategory: (cat: CategoryResponse, globalMode: boolean) => void;
  onFields: (cat: CategoryResponse) => void;
  onEdit: (cat: CategoryResponse) => void;
  onArchiveToggle: (cat: CategoryResponse) => void;
  onDelete: (cat: CategoryResponse) => void;
}) {
  if (!canManage) return null;
  const isGlobal = c.scope === 'global';
  const canMutate = !isGlobal || isSuperAdmin;
  const isArchived = c.status === 'archived';
  const base =
    variant === 'mobile'
      ? 'touch-target rounded-md border px-2.5 py-1'
      : 'touch-target rounded px-2 py-1';
  const subLabel = variant === 'mobile' ? '+ Subcategory' : '+ Sub';

  return (
    <>
      {!isArchived && (
        <button
          type="button"
          onClick={() => onSubcategory(c, isGlobal && isSuperAdmin)}
          className={`${base} ${variant === 'mobile' ? 'border-slate-200 ' : ''}font-medium text-slate-700 hover:bg-slate-50`}
        >
          {subLabel}
        </button>
      )}
      {canMutate && (
        <>
          {!isArchived && (
            <button
              type="button"
              onClick={() => onFields(c)}
              className={`${base} ${variant === 'mobile' ? 'border-emerald-200 ' : ''}font-medium text-emerald-700 hover:bg-emerald-50`}
            >
              Fields
            </button>
          )}
          <button
            type="button"
            onClick={() => onEdit(c)}
            className={`${base} ${variant === 'mobile' ? 'border-slate-200 ' : ''}font-medium text-slate-700 hover:bg-slate-100`}
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onArchiveToggle(c)}
            className={`${base} ${variant === 'mobile' ? 'border-amber-200 ' : ''}font-medium text-amber-800 hover:bg-amber-50`}
          >
            {isArchived ? 'Restore' : 'Archive'}
          </button>
          <button
            type="button"
            onClick={() => onDelete(c)}
            className={`${base} ${variant === 'mobile' ? 'border-red-200 ' : ''}font-medium text-red-600 hover:bg-red-50`}
          >
            Delete
          </button>
        </>
      )}
    </>
  );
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
