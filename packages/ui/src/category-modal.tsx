'use client';

import React from 'react';
import type { CategoryResponse } from '@palnadu/contracts';
import { CategoryMetadataFields } from './category-metadata-fields';
import { CategoryFormFields } from './category-modal-fields';
import type { CategorySavePayload } from './category-modal-helpers';
import { InlineAlert } from './inline-alert';
import { useCategoryModalState } from './use-category-modal-state';
import { DialogFooterActions, WorkflowDialog } from './workflow-dialog';

export type { CategorySavePayload };

export interface CategoryModalProps {
  save: (data: CategorySavePayload) => Promise<unknown>;
  uploadImage?: (file: File) => Promise<string>;
  category?: CategoryResponse | null;
  defaultParentId?: string | null;
  globalMode?: boolean;
  categories: CategoryResponse[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (saved?: CategoryResponse) => void;
}

export function CategoryModal({
  category,
  defaultParentId,
  globalMode = false,
  categories,
  isOpen,
  onClose,
  onSuccess,
  save,
  uploadImage,
}: CategoryModalProps) {
  const s = useCategoryModalState({
    category,
    defaultParentId,
    globalMode,
    onClose,
    onSuccess,
    save,
  });
  if (!isOpen) return null;

  return (
    <WorkflowDialog
      size="md"
      title={s.title}
      onClose={onClose}
      dirty={s.dirty}
      busy={s.isSubmitting}
      footer={
        <DialogFooterActions
          formId={s.formId}
          busy={s.isSubmitting}
          submitLabel={s.isEditing ? 'Save Changes' : 'Create Category'}
          onCancel={onClose}
        />
      }
    >
      <form id={s.formId} onSubmit={s.handleSubmit} noValidate className="space-y-4">
        {s.validation.formError && (
          <InlineAlert
            tone="error"
            message={s.validation.formError}
            onDismiss={() => s.validation.setFormError(null)}
          />
        )}
        <CategoryFormFields
          isSubcategory={s.isSubcategory}
          isEditing={s.isEditing}
          isSubmitting={s.isSubmitting}
          name={s.name}
          slug={s.slug}
          parentId={s.parentId}
          showSlugEditor={s.showSlugEditor}
          nameError={s.validation.getError('name')}
          slugError={s.validation.getError('slug')}
          categories={categories}
          editingCategoryId={category?.id}
          globalParentOnly={globalMode || category?.scope === 'global'}
          onNameChange={s.handleNameChange}
          onNameBlur={() => s.validation.onFieldBlur('name', { name: s.name, slug: s.slug })}
          onParentChange={s.setParentId}
          onShowSlugEditor={() => s.setShowSlugEditor(true)}
          onHideSlugEditor={() => s.setShowSlugEditor(false)}
          onSlugChange={(next) => {
            s.setIsManualSlug(true);
            s.setSlug(next);
            s.validation.onFieldChange('slug', { name: s.name, slug: next });
          }}
          onSlugBlur={(normalized) => {
            s.setSlug(normalized);
            s.validation.onFieldBlur('slug', { name: s.name, slug: normalized });
          }}
        />
        <CategoryMetadataFields
          isEditing={s.isEditing}
          isSubmitting={s.isSubmitting}
          description={s.description}
          imageUrl={s.imageUrl}
          displayOrder={s.displayOrder}
          status={s.status}
          uploadImage={uploadImage}
          onDescriptionChange={s.setDescription}
          onImageUrlChange={s.setImageUrl}
          onDisplayOrderChange={s.setDisplayOrder}
          onStatusChange={s.setStatus}
          onUploadError={(msg) => s.validation.setFormError(msg)}
        />
      </form>
    </WorkflowDialog>
  );
}
