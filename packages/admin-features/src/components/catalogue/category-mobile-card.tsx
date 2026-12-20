'use client';

import React from 'react';
import type { CategoryResponse } from '@palnadu/contracts';
import type { CategoryTreeRow } from '../../lib/category-hierarchy';

export interface CategoryRowActions {
  canManage: boolean;
  onSubcategory: (cat: CategoryResponse) => void;
  onFields: (cat: CategoryResponse) => void;
  onEdit: (cat: CategoryResponse) => void;
  onDelete: (cat: CategoryResponse) => void;
}

export function CategoryMobileCard({
  row: { category: c, depth, parentName },
  canManage,
  onSubcategory,
  onFields,
  onEdit,
  onDelete,
}: { row: CategoryTreeRow } & CategoryRowActions) {
  const isEditable = canManage && c.scope !== 'global';
  return (
    <div
      style={depth > 0 ? { marginLeft: `${Math.min(depth, 3) * 14}px` } : undefined}
      className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {isEditable ? (
            <button
              type="button"
              onClick={() => onEdit(c)}
              className="break-words text-left font-semibold text-sm text-slate-900 hover:text-emerald-700"
            >
              {depth > 0 ? '↳ ' : ''}
              {c.name}
            </button>
          ) : (
            <div className="break-words font-semibold text-sm text-slate-900">
              {depth > 0 ? '↳ ' : ''}
              {c.name}
            </div>
          )}
          {parentName && <div className="text-xs text-slate-500">Under {parentName}</div>}
        </div>
        {c.scope === 'global' && (
          <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
            Global
          </span>
        )}
      </div>
      {canManage && (
        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2 text-xs">
          <button
            type="button"
            onClick={() => onSubcategory(c)}
            className="touch-target rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
          >
            + Subcategory
          </button>
          {isEditable && (
            <>
              <button
                type="button"
                onClick={() => onFields(c)}
                className="touch-target rounded-md border border-emerald-200 px-2.5 py-1 font-medium text-emerald-700 hover:bg-emerald-50"
              >
                Fields
              </button>
              <button
                type="button"
                onClick={() => onEdit(c)}
                className="touch-target rounded-md border border-slate-200 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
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
