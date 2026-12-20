'use client';

import React, { useEffect, useState } from 'react';
import type {
  CategoryResponse,
  FormTemplateDto,
  MasterAttributeDto,
  MasterUnitDto,
} from '@palnadu/contracts';
import { useNotification } from '@palnadu/ui/notification-context';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { saveTemplateModalAction, type TemplateModalMode } from './template-editor-actions';
import { TemplateEditorFooter, TemplateEditorModalBody } from './template-editor-body';
import {
  buildTemplateFormState,
  getTemplateModalTitle,
  resolveInitialTemplateTab,
  type TemplateModalTab,
} from './template-editor-helpers';

export type { TemplateModalMode, TemplateModalTab };

export function TemplateEditorModal({
  isOpen,
  mode,
  template,
  initialTab,
  categories,
  attributes,
  units,
  onClose,
  onSaved,
  onAttributeCreated,
}: {
  isOpen: boolean;
  mode: TemplateModalMode;
  template: FormTemplateDto | null;
  initialTab?: TemplateModalTab;
  categories: readonly CategoryResponse[];
  attributes: readonly MasterAttributeDto[];
  units: readonly MasterUnitDto[];
  onClose: () => void;
  onSaved: () => void;
  onAttributeCreated: (attr: MasterAttributeDto) => void;
}) {
  const { notify } = useNotification();
  const [activeTab, setActiveTab] = useState<TemplateModalTab>(() =>
    resolveInitialTemplateTab(mode, initialTab),
  );
  const [form, setForm] = useState(() => buildTemplateFormState(mode, template));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setActiveTab(resolveInitialTemplateTab(mode, initialTab));
    setForm(buildTemplateFormState(mode, template));
  }, [isOpen, mode, template, initialTab]);

  if (!isOpen) return null;

  const isAssignOnly = mode === 'assign';

  const handleSave = async () => {
    setError(null);
    setBusy(true);
    try {
      await saveTemplateModalAction({
        mode,
        template,
        name: form.name,
        slug: form.slug,
        description: form.description,
        fields: form.fields,
        categoryIds: form.categoryIds,
      });
      notify({
        type: 'success',
        message: isAssignOnly ? 'Template category assignments updated.' : 'Template saved.',
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save template');
    } finally {
      setBusy(false);
    }
  };

  return (
    <WorkflowDialog
      title={getTemplateModalTitle(mode, template)}
      size="lg"
      busy={busy}
      onClose={onClose}
      footer={
        <TemplateEditorFooter
          isPreviewOnly={mode === 'preview'}
          isAssignOnly={isAssignOnly}
          busy={busy}
          onClose={onClose}
          onSave={() => void handleSave()}
        />
      }
    >
      <TemplateEditorModalBody
        error={error}
        isFieldsEditable={mode === 'create' || mode === 'edit' || mode === 'duplicate'}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        form={form}
        setForm={setForm}
        categories={categories}
        attributes={attributes}
        units={units}
        busy={busy}
        onAttributeCreated={onAttributeCreated}
      />
    </WorkflowDialog>
  );
}
