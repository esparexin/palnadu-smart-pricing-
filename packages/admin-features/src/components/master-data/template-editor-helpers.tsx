'use client';

import React from 'react';
import { slugify, type FormTemplateDto } from '@palnadu/contracts';
import type { TemplateModalMode } from './template-editor-actions';
import { toTemplateFieldDraft, type TemplateFieldDraft } from './template-field-row';

export type TemplateModalTab = 'fields' | 'categories' | 'preview';

export function getTemplateModalTitle(
  mode: TemplateModalMode,
  source: FormTemplateDto | null,
): string {
  if (mode === 'create') return 'Create Product Form Template';
  if (mode === 'duplicate') return `Customize Copy: ${source?.name ?? 'Template'}`;
  if (mode === 'assign') return `Assign Categories: ${source?.name ?? ''}`;
  if (mode === 'preview') return `Preview Form: ${source?.name ?? ''}`;
  return `Edit Template: ${source?.name ?? ''}`;
}

export function resolveInitialTemplateTab(
  mode: TemplateModalMode,
  fallback?: TemplateModalTab,
): TemplateModalTab {
  if (mode === 'assign') return 'categories';
  if (mode === 'preview') return 'preview';
  return fallback ?? 'fields';
}

export function buildTemplateFormState(mode: TemplateModalMode, template: FormTemplateDto | null) {
  if (!template) {
    return {
      name: '',
      slug: '',
      manualSlug: false,
      description: '',
      fields: [] as TemplateFieldDraft[],
      categoryIds: new Set<string>(),
    };
  }
  const isCopy = mode === 'duplicate';
  const nextName = isCopy ? `${template.name} (Custom)` : template.name;
  return {
    name: nextName,
    slug: isCopy ? slugify(nextName) : template.slug,
    manualSlug: !isCopy,
    description: template.description ?? '',
    fields: template.fields.map(toTemplateFieldDraft),
    categoryIds: new Set(isCopy ? [] : template.assignedCategoryIds),
  };
}

export function moveTemplateFieldItem(
  fields: TemplateFieldDraft[],
  index: number,
  dir: -1 | 1,
): TemplateFieldDraft[] {
  const target = index + dir;
  if (target < 0 || target >= fields.length) return fields;
  const next = [...fields];
  const item = next[index];
  if (!item) return fields;
  next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

export interface TemplateModalFormState {
  name: string;
  slug: string;
  manualSlug: boolean;
  description: string;
  fields: TemplateFieldDraft[];
  categoryIds: Set<string>;
}

export function TemplateEditorTabBar({
  activeTab,
  fieldCount,
  categoryCount,
  onChange,
}: {
  activeTab: TemplateModalTab;
  fieldCount: number;
  categoryCount: number;
  onChange: (tab: TemplateModalTab) => void;
}) {
  return (
    <div className="flex gap-2 border-b border-slate-200 pb-2 text-xs">
      {(
        [
          ['fields', `Fields (${fieldCount})`],
          ['categories', `Categories (${categoryCount})`],
          ['preview', 'Preview Form'],
        ] as const
      ).map(([key, label]) => (
        <button
          key={key}
          type="button"
          onClick={() => onChange(key)}
          className={`rounded-md px-3 py-1.5 font-medium ${activeTab === key ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
