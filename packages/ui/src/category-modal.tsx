'use client';

import React, { useRef, useState } from 'react';
import type { CategoryResponse } from '@palnadu/contracts';
import { WorkflowDialog } from './workflow-dialog';

export interface CategoryModalProps {
  save: (data: { name: string; slug: string; parentId?: string | null }) => Promise<unknown>;
  category?: CategoryResponse | null;
  categories: CategoryResponse[];
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function categoryFields(category: CategoryModalProps['category']) {
  return {
    name: category?.name ?? '',
    slug: category?.slug ?? '',
    parentId: category?.parentId ?? '',
  };
}

export function CategoryModal({
  category,
  categories,
  isOpen,
  onClose,
  onSuccess,
  save,
}: CategoryModalProps) {
  const initial = categoryFields(category);
  const isEditing = Boolean(category);
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [parentId, setParentId] = useState<string>(initial.parentId);
  const [isManualSlug, setIsManualSlug] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitting = useRef(false);
  if (!isOpen) return null;

  const validParentOptions = categories.filter((c) => !category || c.id !== category.id);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!isManualSlug) {
      setSlug(slugify(val));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current) return;
    setError(null);
    if (!name.trim() || !slug.trim()) {
      setError('Both name and slug are required.');
      return;
    }

    submitting.current = true;
    setIsSubmitting(true);
    try {
      const selectedParent = parentId.trim() ? parentId : null;
      await save({ name: name.trim(), slug: slug.trim(), parentId: selectedParent });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save category';
      setError(msg);
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <WorkflowDialog
      title={isEditing ? 'Edit Category' : 'Add Category'}
      onClose={onClose}
      dirty={name !== initial.name || slug !== initial.slug || parentId !== initial.parentId}
      busy={isSubmitting}
    >
      {error && (
        <div className="mt-4 rounded-md bg-red-50 p-3 text-red-800 text-xs" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="cat-name" className="block font-medium text-slate-700 text-xs">
            Category Name *
          </label>
          <input
            disabled={isSubmitting}
            id="cat-name"
            type="text"
            required
            value={name}
            onChange={handleNameChange}
            placeholder="e.g. Surveillance Cameras"
            className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="cat-slug" className="block font-medium text-slate-700 text-xs">
            Slug (URL Identifier) *
          </label>
          <input
            disabled={isSubmitting}
            id="cat-slug"
            type="text"
            required
            value={slug}
            onChange={(e) => {
              setIsManualSlug(true);
              setSlug(slugify(e.target.value));
            }}
            placeholder="e.g. surveillance-cameras"
            className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="cat-parent" className="block font-medium text-slate-700 text-xs">
            Parent Category (Optional)
          </label>
          <select
            disabled={isSubmitting}
            id="cat-parent"
            value={parentId}
            onChange={(e) => setParentId(e.target.value)}
            className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          >
            <option value="">None (Top-Level Root Category)</option>
            {validParentOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.slug})
              </option>
            ))}
          </select>
        </div>

        <div className="sticky bottom-0 mt-6 flex justify-end border-t border-slate-200 bg-white py-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="touch-target rounded-md bg-emerald-600 px-4 py-2 font-medium text-sm text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Category'}
          </button>
        </div>
      </form>
    </WorkflowDialog>
  );
}
