'use client';

import React, { useEffect, useState } from 'react';
import type { CategoryResponse } from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { DialogFooterActions, WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import {
  CategoryAttributeListSection,
  CategoryAttributeSearchBar,
} from './category-attribute-modal-sections';
import { InheritedAttributesNote, mappedAttributesSignature } from './category-attribute-rows';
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
          <CategoryAttributeSearchBar
            hasAttributes={state.attributes.length > 0}
            search={search}
            addingNew={addingNew}
            onSearchChange={setSearch}
            onAddNew={() => setAddingNew(true)}
          />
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

        <CategoryAttributeListSection
          loading={state.loading}
          totalCount={state.attributes.length}
          visibleAttributes={visibleAttributes}
          selectedCount={selectedCount}
          mapped={state.mapped}
          inheritedIds={inheritedIds}
          onToggleAttr={state.toggleAttr}
          onToggleRequired={state.toggleRequired}
        />
      </div>
    </WorkflowDialog>
  );
}
