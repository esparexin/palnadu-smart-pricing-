'use client';

import React from 'react';
import type {
  CategoryResponse,
  FormTemplateDto,
  MasterDataEntityType,
  PendingShareItemDto,
} from '@palnadu/contracts';
import type { MasterDataTab } from './master-data-helpers';
import { MasterDataRowList, PendingReviewList, type MasterDataListRow } from './master-data-lists';
import type { TemplateModalMode } from './template-editor-modal';
import { TemplatesTabPanel } from './templates-tab-panel';

export function MasterDataTabsBar({
  tab,
  isSuperAdmin,
  pendingCount,
  onSelect,
}: {
  tab: MasterDataTab;
  isSuperAdmin: boolean;
  pendingCount: number;
  onSelect: (next: MasterDataTab) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Master data sections"
      className="flex gap-2 overflow-x-auto border-b border-line pb-2"
    >
      {(['templates', 'models', 'units', 'attributes'] as const).map((t) => (
        <button
          key={t}
          type="button"
          role="tab"
          aria-selected={tab === t}
          onClick={() => onSelect(t)}
          className={`touch-target rounded-md px-3 py-1.5 text-sm font-medium capitalize ${tab === t ? 'bg-accent text-white' : 'text-ink-muted hover:bg-surface'}`}
        >
          {t}
        </button>
      ))}
      {isSuperAdmin && (
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'review'}
          onClick={() => onSelect('review')}
          className={`touch-target rounded-md px-3 py-1.5 text-sm font-medium ${tab === 'review' ? 'bg-accent text-white' : 'text-ink-muted hover:bg-surface'}`}
        >
          Review ({pendingCount})
        </button>
      )}
    </div>
  );
}

export function MasterDataTabContent({
  tab,
  pending,
  templates,
  categories,
  rows,
  canManage,
  onReview,
  onTemplateAction,
  onDeleteTemplate,
  onEditRow,
  onDeleteRow,
  onShareRow,
}: {
  tab: MasterDataTab;
  pending: PendingShareItemDto[];
  templates: FormTemplateDto[];
  categories: CategoryResponse[];
  rows: MasterDataListRow[];
  canManage: boolean;
  onReview: (item: PendingShareItemDto, action: 'promote_global' | 'reject') => void;
  onTemplateAction: (mode: TemplateModalMode, tpl: FormTemplateDto) => void;
  onDeleteTemplate: (tpl: FormTemplateDto) => void;
  onEditRow: (id: string) => void;
  onDeleteRow: (row: MasterDataListRow) => void;
  onShareRow: (type: MasterDataEntityType, id: string) => void;
}) {
  if (tab === 'review') {
    return <PendingReviewList items={pending} onReview={onReview} />;
  }
  if (tab === 'templates') {
    return (
      <TemplatesTabPanel
        templates={templates}
        categories={categories}
        canManage={canManage}
        onAction={onTemplateAction}
        onDelete={onDeleteTemplate}
      />
    );
  }
  return (
    <MasterDataRowList
      rows={rows}
      canManage={canManage}
      onEdit={onEditRow}
      onDelete={onDeleteRow}
      onShare={onShareRow}
    />
  );
}
