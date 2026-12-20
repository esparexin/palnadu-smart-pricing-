'use client';

import React from 'react';
import {
  slugify,
  type CategoryResponse,
  type MasterAttributeDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { DialogFooterActions } from '@palnadu/ui/workflow-dialog';
import {
  TemplateEditorTabBar,
  type TemplateModalFormState,
  type TemplateModalTab,
} from './template-editor-helpers';
import { TemplateMetadataInputs, TemplateModalFieldsBody } from './template-editor-sections';
import { TemplateCategoryPicker } from './template-picker-controls';
import { TemplatePreviewPane } from './template-preview-pane';

export function TemplateEditorFooter({
  isPreviewOnly,
  isAssignOnly,
  busy,
  onClose,
  onSave,
}: {
  isPreviewOnly: boolean;
  isAssignOnly: boolean;
  busy: boolean;
  onClose: () => void;
  onSave: () => void;
}) {
  if (isPreviewOnly) {
    return (
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="touch-target rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Close
        </button>
      </div>
    );
  }
  return (
    <DialogFooterActions
      submitLabel={isAssignOnly ? 'Save Assignments' : 'Save Template'}
      busyLabel="Saving..."
      busy={busy}
      onCancel={onClose}
      onSubmit={onSave}
    />
  );
}

export function TemplateEditorModalBody({
  error,
  isFieldsEditable,
  activeTab,
  onTabChange,
  form,
  setForm,
  categories,
  attributes,
  units,
  busy,
  onAttributeCreated,
}: {
  error: string | null;
  isFieldsEditable: boolean;
  activeTab: TemplateModalTab;
  onTabChange: (tab: TemplateModalTab) => void;
  form: TemplateModalFormState;
  setForm: React.Dispatch<React.SetStateAction<TemplateModalFormState>>;
  categories: readonly CategoryResponse[];
  attributes: readonly MasterAttributeDto[];
  units: readonly MasterUnitDto[];
  busy: boolean;
  onAttributeCreated: (attr: MasterAttributeDto) => void;
}) {
  return (
    <div className="space-y-4">
      {error && <InlineAlert tone="error" message={error} />}

      {isFieldsEditable && (
        <>
          <TemplateMetadataInputs
            name={form.name}
            slug={form.slug}
            description={form.description}
            busy={busy}
            onNameChange={(name) =>
              setForm((p) => ({ ...p, name, slug: p.manualSlug ? p.slug : slugify(name) }))
            }
            onSlugChange={(slug) => setForm((p) => ({ ...p, manualSlug: true, slug }))}
            onDescriptionChange={(description) => setForm((p) => ({ ...p, description }))}
          />
          <TemplateEditorTabBar
            activeTab={activeTab}
            fieldCount={form.fields.length}
            categoryCount={form.categoryIds.size}
            onChange={onTabChange}
          />
        </>
      )}

      {activeTab === 'fields' && isFieldsEditable && (
        <TemplateModalFieldsBody
          fields={form.fields}
          attributes={attributes}
          units={units}
          busy={busy}
          onFieldsChange={(updater) =>
            setForm((p) => ({
              ...p,
              fields: typeof updater === 'function' ? updater(p.fields) : updater,
            }))
          }
          onAttributeCreated={onAttributeCreated}
        />
      )}

      {activeTab === 'categories' && (
        <TemplateCategoryPicker
          categories={categories}
          selectedIds={form.categoryIds}
          disabled={busy}
          onToggle={(id) =>
            setForm((p) => {
              const categoryIds = new Set(p.categoryIds);
              if (categoryIds.has(id)) categoryIds.delete(id);
              else categoryIds.add(id);
              return { ...p, categoryIds };
            })
          }
        />
      )}

      {activeTab === 'preview' && (
        <TemplatePreviewPane templateName={form.name} fields={form.fields} units={units} />
      )}
    </div>
  );
}
