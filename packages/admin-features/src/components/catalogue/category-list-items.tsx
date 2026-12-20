'use client';

import React from 'react';
import type { CategoryTreeRow } from '../../lib/category-hierarchy';
import { CategoryMobileCard, type CategoryRowActions } from './category-mobile-card';

export { CategoryMobileCard, type CategoryRowActions };

export function CategoryTableRow({
  row: { category: c, depth, parentName },
  canManage,
  onSubcategory,
  onFields,
  onEdit,
  onDelete,
}: { row: CategoryTreeRow } & CategoryRowActions) {
  const isEditable = canManage && c.scope !== 'global';
  return (
    <tr className="transition hover:bg-slate-50/70">
      <td className="px-5 py-3">
        <div
          style={depth > 0 ? { paddingLeft: `${Math.min(depth, 4) * 20}px` } : undefined}
          className="flex items-center gap-2"
        >
          {depth > 0 && (
            <span className="text-slate-400" aria-hidden="true">
              ↳
            </span>
          )}
          {isEditable ? (
            <button
              type="button"
              onClick={() => onEdit(c)}
              className="text-left font-semibold text-slate-900 hover:text-emerald-700 focus-visible:underline"
            >
              {c.name}
            </button>
          ) : (
            <span className="font-semibold text-slate-900">{c.name}</span>
          )}
          {depth === 0 && parentName && (
            <span className="text-xs text-slate-500">({parentName})</span>
          )}
          {c.scope === 'global' && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
              Global
            </span>
          )}
        </div>
      </td>
      <td className="break-all px-5 py-3 font-mono text-xs text-slate-500">{c.slug}</td>
      <td className="px-5 py-3 text-right">
        {canManage && (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSubcategory(c)}
              className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              + Subcategory
            </button>
            {isEditable && (
              <>
                <button
                  type="button"
                  onClick={() => onFields(c)}
                  className="touch-target rounded px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                >
                  Fields
                </button>
                <button
                  type="button"
                  onClick={() => onEdit(c)}
                  className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(c)}
                  className="touch-target rounded px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}
