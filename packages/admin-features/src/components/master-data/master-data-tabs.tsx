'use client';

import React from 'react';
import type {
  CategoryResponse,
  FormTemplateDto,
  MasterDataEntityType,
  PendingShareItemDto,
} from '@palnadu/contracts';
import { TabList } from '@palnadu/ui/tablist';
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
  const tabs: Array<{ id: MasterDataTab; label: string }> = [
    { id: 'templates', label: 'Templates' },
    { id: 'models', label: 'Models' },
    { id: 'units', label: 'Units' },
    { id: 'attributes', label: 'Attributes' },
  ];
  if (isSuperAdmin) {
    tabs.push({ id: 'review', label: `Review (${pendingCount})` });
  }

  return (
    <TabList
      ariaLabel="Master data sections"
      tabs={tabs}
      activeId={tab}
      onSelect={onSelect}
      className="flex flex-wrap gap-2 border-b border-line pb-2"
    />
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
