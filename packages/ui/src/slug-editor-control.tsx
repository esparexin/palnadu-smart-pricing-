'use client';

import React from 'react';
import { fieldInputClass, FormField } from './form-field';

export function SlugEditorControl({
  id,
  placeholder,
  showSlugEditor,
  slugError,
  slug,
  isEditing,
  isSubmitting,
  onShowEditor,
  onHideEditor,
  onChange,
  onBlur,
}: {
  id: string;
  placeholder: string;
  showSlugEditor: boolean;
  slugError: string | null;
  slug: string;
  isEditing: boolean;
  isSubmitting: boolean;
  onShowEditor: () => void;
  onHideEditor: () => void;
  onChange: (next: string) => void;
  onBlur: () => void;
}) {
  if (showSlugEditor || slugError) {
    return (
      <FormField
        id={id}
        label="URL Slug"
        required
        error={slugError}
        rightAction={
          !slugError && (
            <button
              type="button"
              onClick={onHideEditor}
              className="text-xs font-medium text-slate-500 hover:text-slate-700"
            >
              Hide
            </button>
          )
        }
      >
        {(controlProps) => (
          <input
            {...controlProps}
            disabled={isSubmitting}
            type="text"
            required
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            value={slug}
            onChange={(e) => onChange(e.target.value.toLowerCase())}
            onBlur={onBlur}
            placeholder={placeholder}
            className={fieldInputClass(Boolean(slugError), 'emerald', 'font-mono')}
          />
        )}
      </FormField>
    );
  }
  if (!isEditing) return null;
  return (
    <div className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
      <span className="truncate font-mono">URL: /{slug || 'auto-generated'}</span>
      <button
        type="button"
        onClick={onShowEditor}
        className="shrink-0 font-medium text-emerald-700 hover:text-emerald-800"
      >
        Edit URL
      </button>
    </div>
  );
}
