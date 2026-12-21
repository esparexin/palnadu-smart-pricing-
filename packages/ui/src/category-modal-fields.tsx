'use client';

import React from 'react';
import {
  slugify,
  validateSlug,
  type CategoryResponse,
  type CategoryStatus,
} from '@palnadu/contracts';
import { fieldInputClass, FormField } from './form-field';
import { SlugEditorControl } from './slug-editor-control';

export type CategoryValues = { name: string; slug: string };
export const CATEGORY_FIELD_IDS = { name: 'cat-name', slug: 'cat-slug' } as const;
export const CATEGORY_VALIDATORS = {
  name: (v: CategoryValues) => (v.name.trim() ? null : 'Category name is required.'),
  slug: (v: CategoryValues) => validateSlug(v.slug),
};

export function resolveCategoryModalTitle(params: {
  isEditing: boolean;
  isSubcategory: boolean;
  globalMode: boolean;
  categoryScope?: string;
}): string {
  if (params.isEditing) {
    return params.globalMode || params.categoryScope === 'global'
      ? 'Edit Global Category'
      : 'Edit Category';
  }
  if (params.globalMode) {
    return params.isSubcategory ? 'Add Global Subcategory' : 'Add Global Category';
  }
  return params.isSubcategory ? 'Add Subcategory' : 'Add Category';
}

function orEmpty(value: string | null | undefined): string {
  return value || '';
}

export function initialCategoryFields(
  category?: CategoryResponse | null,
  defaultParentId?: string | null,
) {
  if (!category) {
    return {
      name: '',
      slug: '',
      parentId: orEmpty(defaultParentId),
      description: '',
      imageUrl: '',
      displayOrder: 0,
      status: 'active' as CategoryStatus,
    };
  }
  return {
    name: category.name,
    slug: category.slug,
    parentId: orEmpty(category.parentId ?? defaultParentId),
    description: orEmpty(category.description),
    imageUrl: orEmpty(category.imageUrl),
    displayOrder: category.displayOrder ?? 0,
    status: (category.status || 'active') as CategoryStatus,
  };
}

export function CategoryFormFields({
  isSubcategory,
  isEditing,
  isSubmitting,
  name,
  slug,
  parentId,
  showSlugEditor,
  nameError,
  slugError,
  categories,
  editingCategoryId,
  globalParentOnly = false,
  onNameChange,
  onNameBlur,
  onParentChange,
  onShowSlugEditor,
  onHideSlugEditor,
  onSlugChange,
  onSlugBlur,
}: {
  isSubcategory: boolean;
  isEditing: boolean;
  isSubmitting: boolean;
  name: string;
  slug: string;
  parentId: string;
  showSlugEditor: boolean;
  nameError: string | null;
  slugError: string | null;
  categories: CategoryResponse[];
  editingCategoryId?: string;
  globalParentOnly?: boolean;
  onNameChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onNameBlur: () => void;
  onParentChange: (value: string) => void;
  onShowSlugEditor: () => void;
  onHideSlugEditor: () => void;
  onSlugChange: (next: string) => void;
  onSlugBlur: (normalized: string) => void;
}) {
  const validParentOptions = categories.filter(
    (c) =>
      (!editingCategoryId || c.id !== editingCategoryId) &&
      (!globalParentOnly || c.scope === 'global'),
  );
  const parentNameMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <>
      <FormField
        id="cat-name"
        label={isSubcategory ? 'Subcategory Name' : 'Category Name'}
        required
        error={nameError}
      >
        {(controlProps) => (
          <input
            {...controlProps}
            autoFocus
            disabled={isSubmitting}
            type="text"
            required
            value={name}
            onChange={onNameChange}
            onBlur={onNameBlur}
            placeholder={isSubcategory ? 'e.g. Dome Cameras' : 'e.g. Surveillance Cameras'}
            className={fieldInputClass(Boolean(nameError))}
          />
        )}
      </FormField>

      <FormField id="cat-parent" label="Parent Category (optional)">
        {(controlProps) => (
          <select
            {...controlProps}
            disabled={isSubmitting}
            value={parentId}
            onChange={(e) => onParentChange(e.target.value)}
            className={fieldInputClass(false)}
          >
            <option value="">Top-Level Category</option>
            {validParentOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.parentId && parentNameMap.has(c.parentId)
                  ? `${parentNameMap.get(c.parentId)} › ${c.name}`
                  : c.name}
              </option>
            ))}
          </select>
        )}
      </FormField>

      <SlugEditorControl
        id="cat-slug"
        placeholder="e.g. surveillance-cameras"
        showSlugEditor={showSlugEditor}
        slugError={slugError}
        slug={slug}
        isEditing={isEditing}
        isSubmitting={isSubmitting}
        onShowEditor={onShowSlugEditor}
        onHideEditor={onHideSlugEditor}
        onChange={onSlugChange}
        onBlur={() => onSlugBlur(slugify(slug))}
      />
    </>
  );
}
