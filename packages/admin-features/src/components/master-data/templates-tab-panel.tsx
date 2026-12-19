'use client';

import React, { useMemo } from 'react';
import type { CategoryResponse, FormTemplateDto } from '@palnadu/contracts';
import type { TemplateModalMode } from './template-editor-modal';

export function TemplatesTabPanel({
  templates,
  categories,
  canManage,
  onAction,
  onDelete,
}: {
  templates: readonly FormTemplateDto[];
  categories: readonly CategoryResponse[];
  canManage: boolean;
  onAction: (mode: TemplateModalMode, template: FormTemplateDto) => void;
  onDelete: (template: FormTemplateDto) => void;
}) {
  const categoryNames = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  if (templates.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
        No form templates available yet. Create one to get started.
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      <p className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs text-slate-600">
        Templates automatically show the right specification fields in <strong>Add Product</strong>{' '}
        when you select a category. Customize a copy only if your shop needs extra or different
        fields.
      </p>
      {templates.map((tpl) => {
        const essentialCount = tpl.fields.filter((f) => f.section === 'essential').length;
        const additionalCount = tpl.fields.length - essentialCount;
        const isEditable = canManage && tpl.scope === 'shop';
        const assignedNames = tpl.assignedCategoryIds
          .map((id) => categoryNames.get(id))
          .filter((name): name is string => Boolean(name));

        return (
          <div
            key={tpl.id}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-sm text-slate-900">{tpl.name}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium capitalize ${
                    tpl.scope === 'global'
                      ? 'bg-slate-100 text-slate-600'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {tpl.scope}
                </span>
              </div>
              {tpl.description && <p className="text-xs text-slate-500">{tpl.description}</p>}
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                <span>
                  {essentialCount} essential · {additionalCount} additional
                </span>
                {assignedNames.length > 0 && (
                  <span className="truncate text-emerald-700">
                    Categories: {assignedNames.join(', ')}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => onAction('preview', tpl)}
                className="touch-target rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Preview
              </button>
              {canManage && (
                <>
                  <button
                    type="button"
                    onClick={() => onAction('assign', tpl)}
                    className="touch-target rounded border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Assign
                  </button>
                  <button
                    type="button"
                    onClick={() => onAction('duplicate', tpl)}
                    className="touch-target rounded border border-emerald-200 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50"
                  >
                    {tpl.scope === 'global' ? 'Customize Copy' : 'Duplicate'}
                  </button>
                </>
              )}
              {isEditable && (
                <>
                  <button
                    type="button"
                    onClick={() => onAction('edit', tpl)}
                    className="touch-target rounded px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(tpl)}
                    className="touch-target rounded px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
