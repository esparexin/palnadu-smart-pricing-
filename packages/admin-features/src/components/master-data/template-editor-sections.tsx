'use client';

import React from 'react';
import type { MasterAttributeDto, MasterUnitDto } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import {
  buildTemplateFormState,
  getTemplateModalTitle,
  moveTemplateFieldItem,
  resolveInitialTemplateTab,
  type TemplateModalTab,
} from './template-editor-helpers';
import {
  createFieldDraftFromAttribute,
  TemplateFieldRow,
  type TemplateFieldDraft,
} from './template-field-row';
import { TemplateAttributeAdder } from './template-picker-controls';

export {
  buildTemplateFormState,
  getTemplateModalTitle,
  resolveInitialTemplateTab,
  type TemplateModalTab,
};

export function TemplateMetadataInputs({
  name,
  slug,
  description,
  busy,
  onNameChange,
  onSlugChange,
  onDescriptionChange,
}: {
  name: string;
  slug: string;
  description: string;
  busy: boolean;
  onNameChange: (val: string) => void;
  onSlugChange: (val: string) => void;
  onDescriptionChange: (val: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <FormField id="tpl-name" label="Template Name" required>
        {(props) => (
          <input
            {...props}
            value={name}
            disabled={busy}
            onChange={(e) => onNameChange(e.target.value)}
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
            onChange={(e) => onSlugChange(e.target.value)}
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
              onChange={(e) => onDescriptionChange(e.target.value)}
              placeholder="Optional short guide for shop admins"
              className={fieldInputClass(false)}
            />
          )}
        </FormField>
      </div>
    </div>
  );
}

export function TemplateModalFieldsBody({
  fields,
  attributes,
  units,
  busy,
  onFieldsChange,
  onAttributeCreated,
}: {
  fields: TemplateFieldDraft[];
  attributes: readonly MasterAttributeDto[];
  units: readonly MasterUnitDto[];
  busy: boolean;
  onFieldsChange: React.Dispatch<React.SetStateAction<TemplateFieldDraft[]>>;
  onAttributeCreated: (attr: MasterAttributeDto) => void;
}) {
  const usedAttrIds = new Set(fields.map((f) => f.attributeId));
  const moveField = (index: number, dir: -1 | 1) =>
    onFieldsChange((prev) => moveTemplateFieldItem(prev, index, dir));

  return (
    <div className="space-y-3">
      <TemplateAttributeAdder
        attributes={attributes}
        usedAttributeIds={usedAttrIds}
        units={units}
        disabled={busy}
        onAddExisting={(attr) =>
          onFieldsChange((prev) => [...prev, createFieldDraftFromAttribute(attr)])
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
                onFieldsChange((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)))
              }
              onMove={(dir) => moveField(idx, dir)}
              onRemove={() => onFieldsChange((prev) => prev.filter((_, i) => i !== idx))}
            />
          ))}
        </div>
      )}
    </div>
  );
}
