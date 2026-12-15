'use client';

import React, { useRef, useState } from 'react';
import type { BrandResponse } from '@palnadu/contracts';
import { WorkflowDialog } from './workflow-dialog';

export interface BrandModalProps {
  save: (data: { name: string; slug: string; parentId?: string | null }) => Promise<unknown>;
  brand?: BrandResponse | null;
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

export function BrandModal({ brand, isOpen, onClose, onSuccess, save }: BrandModalProps) {
  const isEditing = Boolean(brand);
  const [name, setName] = useState(brand?.name ?? '');
  const [slug, setSlug] = useState(brand?.slug ?? '');
  const [isManualSlug, setIsManualSlug] = useState(isEditing);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitting = useRef(false);
  if (!isOpen) return null;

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
      await save({ name: name.trim(), slug: slug.trim() });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save brand';
      setError(msg);
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <WorkflowDialog
      title={isEditing ? 'Edit Brand' : 'Add Brand'}
      onClose={onClose}
      dirty={name !== (brand?.name ?? '') || slug !== (brand?.slug ?? '')}
      busy={isSubmitting}
    >
      {error && (
        <div className="mt-4 rounded-md bg-red-50 p-3 text-red-800 text-xs" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label htmlFor="brand-name" className="block font-medium text-slate-700 text-xs">
            Brand Name *
          </label>
          <input
            disabled={isSubmitting}
            id="brand-name"
            type="text"
            required
            value={name}
            onChange={handleNameChange}
            placeholder="e.g. Hikvision"
            className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="brand-slug" className="block font-medium text-slate-700 text-xs">
            Slug (URL Identifier) *
          </label>
          <input
            disabled={isSubmitting}
            id="brand-slug"
            type="text"
            required
            value={slug}
            onChange={(e) => {
              setIsManualSlug(true);
              setSlug(slugify(e.target.value));
            }}
            placeholder="e.g. hikvision"
            className="touch-target mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="sticky bottom-0 mt-6 flex justify-end border-t border-slate-200 bg-white py-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="touch-target rounded-md bg-emerald-600 px-4 py-2 font-medium text-sm text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Brand'}
          </button>
        </div>
      </form>
    </WorkflowDialog>
  );
}
