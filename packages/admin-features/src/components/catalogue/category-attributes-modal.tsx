'use client';

import React, { useEffect, useState } from 'react';
import type { CategoryResponse } from '@palnadu/contracts';
import { fieldInputClass } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { DialogFooterActions, WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import {
  CategoryAttributeRow,
  InheritedAttributesNote,
  mappedAttributesSignature,
} from './category-attribute-rows';
import { InlineNewAttributeForm } from './inline-new-attribute-form';
import { useCategoryAttributesState } from './use-category-attributes';

export function CategoryAttributesModal({
  category,
  categories = [],
  isSuperAdmin = false,
  onClose,
}: {
  category: CategoryResponse | null;
  categories?: CategoryResponse[];
  isSuperAdmin?: boolean;
  onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const [addingNew, setAddingNew] = useState(false);
  const state = useCategoryAttributesState(category, categories, onClose, isSuperAdmin);

  useEffect(() => {
    if (!category) return;
    setSearch('');
    setAddingNew(false);
  }, [category]);

  if (!category) return null;

  const inheritedIds = new Set(state.inherited.map((item) => item.entry.attributeId));
  const query = search.trim().toLowerCase();
  const visibleAttributes = state.attributes.filter(
    (a) => !query || a.name.toLowerCase().includes(query) || a.slug.toLowerCase().includes(query),
  );
  const selectedCount = Array.from(state.mapped.values()).filter((v) => v.selected).length;

  return (
    <WorkflowDialog
      size="md"
      title={`Fields · ${category.name}`}
      onClose={onClose}
      dirty={!state.loading && mappedAttributesSignature(state.mapped) !== state.initialSignature}
      busy={state.saving}
      footer={
        <DialogFooterActions
          busy={state.saving}
          disabled={state.loading}
          submitLabel="Save Fields"
          onCancel={onClose}
          onSubmit={() => void state.handleSave()}
        />
      }
    >
      <div className="space-y-3">
        {state.error && (
          <InlineAlert tone="error" message={state.error} onDismiss={() => state.setError(null)} />
        )}
        <InheritedAttributesNote inherited={state.inherited} />

        {!state.loading && (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            {state.attributes.length > 0 ? (
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search reusable attributes..."
                aria-label="Search attributes"
                className={fieldInputClass(false, 'emerald', 'sm:flex-1')}
              />
            ) : (
              <p className="text-sm text-slate-600">
                No reusable attributes yet. Create one to assign fields.
              </p>
            )}
            {!addingNew && (
              <button
                type="button"
                onClick={() => setAddingNew(true)}
                className="min-h-11 shrink-0 rounded-lg border border-emerald-600 px-3.5 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"
              >
                + New Attribute
              </button>
            )}
          </div>
        )}

        {addingNew && (
          <InlineNewAttributeForm
            existingAttributes={state.attributes}
            units={state.units}
            onError={state.setError}
            onCancel={() => setAddingNew(false)}
            onReuseExisting={(existing) => {
              state.selectAttr(existing.id);
              setAddingNew(false);
            }}
            onCreated={(created) => {
              state.setAttributes((prev) => [...prev, created]);
              state.selectAttr(created.id);
              setAddingNew(false);
            }}
          />
        )}

        {state.loading ? (
          <p className="py-3 text-sm text-slate-500">Loading attributes...</p>
        ) : state.attributes.length > 0 && visibleAttributes.length === 0 ? (
          <p className="py-3 text-sm text-slate-500">No attributes matched your search.</p>
        ) : visibleAttributes.length > 0 ? (
          <div className="space-y-1.5">
            {selectedCount > 0 && (
              <p className="text-xs font-medium text-slate-500">
                {selectedCount} field{selectedCount === 1 ? '' : 's'} assigned
              </p>
            )}
            {visibleAttributes.map((attr) => {
              const row = state.mapped.get(attr.id);
              return (
                <CategoryAttributeRow
                  key={attr.id}
                  attr={attr}
                  selected={Boolean(row?.selected)}
                  isRequired={Boolean(row?.isRequired)}
                  isInherited={inheritedIds.has(attr.id)}
                  onToggleSelected={() => state.toggleAttr(attr.id)}
                  onToggleRequired={() => state.toggleRequired(attr.id)}
                />
              );
            })}
          </div>
        ) : null}
      </div>
    </WorkflowDialog>
  );
}
