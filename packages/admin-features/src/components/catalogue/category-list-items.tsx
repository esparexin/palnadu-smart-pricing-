'use client';

import React from 'react';
import type { CategoryTreeRow } from '../../lib/category-hierarchy';
import {
  CategoryActionButtons,
  CategoryMobileCard,
  type CategoryRowActions,
} from './category-mobile-card';

export { CategoryMobileCard, type CategoryRowActions };

function CategoryNameMetaCell({
  category: c,
  depth,
  parentName,
  hasChildren,
  isExpanded,
  onToggleExpand,
}: {
  category: CategoryTreeRow['category'];
  depth: number;
  parentName: string | null;
  hasChildren: boolean;
  isExpanded: boolean;
  onToggleExpand: (id: string) => void;
}) {
  return (
    <div
      style={depth > 0 ? { paddingLeft: `${Math.min(depth, 4) * 20}px` } : undefined}
      className="flex items-center gap-2"
    >
      {hasChildren ? (
        <button
          type="button"
          onClick={() => onToggleExpand(c.id)}
          aria-label={isExpanded ? `Collapse ${c.name}` : `Expand ${c.name}`}
          className="rounded px-1 py-0.5 text-xs text-slate-600 hover:bg-slate-200"
        >
          {isExpanded ? '▾' : '▸'}
        </button>
      ) : (
        <span className="w-4 text-center text-slate-500" aria-hidden="true">
          {depth > 0 ? '↳' : '·'}
        </span>
      )}
      {c.imageUrl && (
        <img
          src={c.imageUrl}
          alt=""
          className="h-7 w-7 shrink-0 rounded border border-slate-200 object-cover"
        />
      )}
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-slate-900">{c.name}</span>
          {depth === 0 && parentName && (
            <span className="text-xs text-slate-500">({parentName})</span>
          )}
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
            {c.scope === 'global' ? 'Global' : 'Shop'}
          </span>
          {c.status === 'archived' && (
            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-800">
              Archived
            </span>
          )}
        </div>
        {c.description && <p className="line-clamp-1 text-xs text-slate-500">{c.description}</p>}
      </div>
    </div>
  );
}

export function CategoryTableRow({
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
  const isEnabled = enabledSet.has(c.id);

  return (
    <tr className="transition hover:bg-slate-50/70">
      <td className="px-5 py-3">
        <CategoryNameMetaCell
          category={c}
          depth={depth}
          parentName={parentName}
          hasChildren={hasChildren}
          isExpanded={isExpanded}
          onToggleExpand={onToggleExpand}
        />
      </td>
      <td className="break-all px-5 py-3 font-mono text-xs text-slate-500">{c.slug}</td>
      <td className="px-5 py-3">
        {!isArchived && (
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-700">
            <input
              type="checkbox"
              disabled={!canManage}
              checked={isEnabled}
              onChange={() => onToggleEnabled(c)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            <span>{isEnabled ? 'Enabled' : 'Hidden'}</span>
          </label>
        )}
      </td>
      <td className="px-5 py-3 text-right">
        <div className="inline-flex items-center gap-1">
          <CategoryActionButtons
            category={c}
            variant="table"
            canManage={canManage}
            isSuperAdmin={isSuperAdmin}
            onSubcategory={onSubcategory}
            onFields={onFields}
            onEdit={onEdit}
            onArchiveToggle={onArchiveToggle}
            onDelete={onDelete}
          />
        </div>
      </td>
    </tr>
  );
}
