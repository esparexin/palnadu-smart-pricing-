'use client';

import React from 'react';
import type { CategoryResponse } from '@palnadu/contracts';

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

  return (
    <>
      {!isArchived && (
        <button
          type="button"
          onClick={() => onSubcategory(c, isGlobal && isSuperAdmin)}
          className={`${base} ${variant === 'mobile' ? 'border-slate-200 ' : ''}font-medium text-slate-700 hover:bg-slate-50`}
        >
          {variant === 'mobile' ? '+ Subcategory' : '+ Sub'}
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
