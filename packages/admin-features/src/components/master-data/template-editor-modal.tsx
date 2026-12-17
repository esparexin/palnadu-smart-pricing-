'use client';

import React, { useEffect, useState } from 'react';
import {
  slugify,
  type CategoryResponse,
  type FormTemplateDto,
  type MasterAttributeDto,
  type MasterUnitDto,
} from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { DialogFooterActions, WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { useNotification } from '@palnadu/ui/notification-context';
import {
  createFieldDraftFromAttribute,
  TemplateFieldRow,
  toTemplateFieldDraft,
  type TemplateFieldDraft,
} from './template-field-row';
import { TemplatePreviewPane } from './template-preview-pane';
import { TemplateAttributeAdder, TemplateCategoryPicker } from './template-picker-controls';
import { saveTemplateModalAction } from './template-editor-actions';

export type TemplateModalMode = 'create' | 'edit' | 'duplicate' | 'assign' | 'preview';
export type TemplateModalTab = 'fields' | 'categories' | 'preview';

function getModalTitle(mode: TemplateModalMode, source: FormTemplateDto | null): string {
  if (mode === 'create') return 'Create Product Form Template';
  if (mode === 'duplicate') return `Customize Copy: ${source?.name ?? 'Template'}`;
  if (mode === 'assign') return `Assign Categories: ${source?.name ?? ''}`;
  if (mode === 'preview') return `Preview Form: ${source?.name ?? ''}`;
  return `Edit Template: ${source?.name ?? ''}`;
}

export function TemplateEditorModal({
  isOpen,
  mode,
  template,
  initialTab = 'fields',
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
  const [activeTab, setActiveTab] = useState<TemplateModalTab>(initialTab);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [manualSlug, setManualSlug] = useState(false);
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState<TemplateFieldDraft[]>([]);
  const [categoryIds, setCategoryIds] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setActiveTab(mode === 'assign' ? 'categories' : mode === 'preview' ? 'preview' : initialTab);
    if (!template) {
      setName('');
      setSlug('');
      setManualSlug(false);
      setDescription('');
      setFields([]);
      setCategoryIds(new Set());
      return;
    }
    const isCopy = mode === 'duplicate';
    const nextName = isCopy ? `${template.name} (Custom)` : template.name;
    setName(nextName);
    setSlug(isCopy ? slugify(nextName) : template.slug);
    setManualSlug(!isCopy);
    setDescription(template.description ?? '');
    setFields(template.fields.map(toTemplateFieldDraft));
    setCategoryIds(new Set(isCopy ? [] : template.assignedCategoryIds));
  }, [isOpen, mode, template, initialTab]);

  if (!isOpen) return null;

  const isFieldsEditable = mode === 'create' || mode === 'edit' || mode === 'duplicate';
  const isAssignOnly = mode === 'assign';
  const isPreviewOnly = mode === 'preview';
  const usedAttrIds = new Set(fields.map((f) => f.attributeId));

  const moveField = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const next = [...prev];
      const item = next[index];
      if (!item) return prev;
      next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const toggleCategory = (id: string) => {
    setCategoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    setError(null);
    setBusy(true);
    try {
      await saveTemplateModalAction({
        mode,
        template,
        name,
        slug,
        description,
        fields,
        categoryIds,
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
      title={getModalTitle(mode, template)}
      size="lg"
      busy={busy}
      onClose={onClose}
      footer={
        isPreviewOnly ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="touch-target rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        ) : (
          <DialogFooterActions
            submitLabel={isAssignOnly ? 'Save Assignments' : 'Save Template'}
            busyLabel="Saving..."
            busy={busy}
            onCancel={onClose}
            onSubmit={() => void handleSave()}
          />
        )
      }
    >
      <div className="space-y-4">
        {error && <InlineAlert tone="error" message={error} />}

        {isFieldsEditable && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="tpl-name" label="Template Name" required>
              {(props) => (
                <input
                  {...props}
                  value={name}
                  disabled={busy}
                  onChange={(e) => {
                    const v = e.target.value;
                    setName(v);
                    if (!manualSlug) setSlug(slugify(v));
                  }}
                  className={fieldInputClass(false)}
                />
              )}
            </FormField>
            <FormField id="tpl-slug" label="Slug" required>
              {(props) => (
                <input
                  {...props}
                  value={slug}
                  disabled={busy}
                  onChange={(e) => {
                    setManualSlug(true);
                    setSlug(e.target.value);
                  }}
                  className={`${fieldInputClass(false)} font-mono`}
                />
              )}
            </FormField>
            <div className="sm:col-span-2">
              <FormField id="tpl-desc" label="Description">
                {(props) => (
                  <input
                    {...props}
                    value={description}
                    disabled={busy}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional short guide for shop admins"
                    className={fieldInputClass(false)}
                  />
                )}
              </FormField>
            </div>
          </div>
        )}

        {!isAssignOnly && !isPreviewOnly && (
          <div className="flex gap-2 border-b border-slate-200 pb-2 text-xs">
            {(
              [
                ['fields', `Fields (${fields.length})`],
                ['categories', `Categories (${categoryIds.size})`],
                ['preview', 'Preview Form'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`rounded-md px-3 py-1.5 font-medium ${activeTab === key ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        {activeTab === 'fields' && isFieldsEditable && (
          <div className="space-y-3">
            <TemplateAttributeAdder
              attributes={attributes}
              usedAttributeIds={usedAttrIds}
              units={units}
              disabled={busy}
              onAddExisting={(attr) =>
                setFields((prev) => [...prev, createFieldDraftFromAttribute(attr)])
              }
              onAttributeCreated={onAttributeCreated}
            />
            {fields.length === 0 ? (
              <p className="text-center text-xs text-slate-500">
                No fields added yet. Pick an attribute above or create a new one.
              </p>
            ) : (
              <div className="space-y-2.5">
                {fields.map((field, idx) => (
                  <TemplateFieldRow
                    key={field.attributeId}
                    draft={field}
                    index={idx}
                    total={fields.length}
                    units={units}
                    availableAttributes={attributes}
                    disabled={busy}
                    onPatch={(patch) =>
                      setFields((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)))
                    }
                    onMove={(dir) => moveField(idx, dir)}
                    onRemove={() => setFields((prev) => prev.filter((_, i) => i !== idx))}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'categories' && (
          <TemplateCategoryPicker
            categories={categories}
            selectedIds={categoryIds}
            disabled={busy}
            onToggle={toggleCategory}
          />
        )}

        {activeTab === 'preview' && (
          <TemplatePreviewPane templateName={name} fields={fields} units={units} />
        )}
      </div>
    </WorkflowDialog>
  );
}
