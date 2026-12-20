'use client';

import React from 'react';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { ImagePreviewBox } from './add-image-helpers';

export function AddImageSourceFields({
  uploadMode,
  onModeChange,
  onFileSelect,
  url,
  onUrlChange,
  activePreviewUrl,
  altText,
  onAltTextChange,
  previewFailed,
  onPreviewError,
}: {
  uploadMode: 'file' | 'url';
  onModeChange: (mode: 'file' | 'url') => void;
  onFileSelect: (file: File | null) => void;
  url: string;
  onUrlChange: (url: string) => void;
  activePreviewUrl: string | null;
  altText: string;
  onAltTextChange: (alt: string) => void;
  previewFailed: boolean;
  onPreviewError: () => void;
}) {
  return (
    <>
      <div className="flex gap-2 border-b border-slate-200 pb-2 text-xs">
        <button
          type="button"
          onClick={() => onModeChange('file')}
          className={`touch-target rounded px-3 py-1 font-medium ${
            uploadMode === 'file' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'
          }`}
        >
          Upload Image File
        </button>
        <button
          type="button"
          onClick={() => onModeChange('url')}
          className={`touch-target rounded px-3 py-1 font-medium ${
            uploadMode === 'url' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'
          }`}
        >
          Image URL
        </button>
      </div>

      {uploadMode === 'file' ? (
        <FormField
          id="img-file"
          label="Choose Image File (JPEG, PNG, WebP, AVIF up to 10MB)"
          required
        >
          {(controlProps) => (
            <input
              {...controlProps}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              required
              onChange={(e) => onFileSelect(e.target.files?.[0] ?? null)}
              className={fieldInputClass(false, 'emerald', 'bg-white')}
            />
          )}
        </FormField>
      ) : (
        <FormField id="img-url" label="Image URL" required>
          {(controlProps) => (
            <input
              {...controlProps}
              type="url"
              required
              value={url}
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder="https://example.com/assets/cam-4mp.jpg"
              className={fieldInputClass(false, 'emerald', 'bg-white')}
            />
          )}
        </FormField>
      )}

      <ImagePreviewBox
        src={activePreviewUrl}
        alt={altText || 'Selected image preview'}
        failed={previewFailed}
        onError={onPreviewError}
      />

      <FormField id="img-alt" label="Alt Text / Description">
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            value={altText}
            onChange={(e) => onAltTextChange(e.target.value)}
            placeholder="Front angle view of dome camera"
            className={fieldInputClass(false, 'emerald', 'bg-white')}
          />
        )}
      </FormField>
    </>
  );
}

export function AddImageFormActions({
  replaceImageId,
  isSubmitting,
  onCancel,
}: {
  replaceImageId?: string;
  isSubmitting: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 pt-2">
      <button
        type="button"
        onClick={onCancel}
        className="touch-target rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-slate-700 text-xs hover:bg-slate-100"
      >
        Cancel
      </button>
      <button
        type="submit"
        disabled={isSubmitting}
        className="touch-target rounded-md bg-emerald-600 px-3 py-1.5 font-medium text-xs text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {isSubmitting
          ? replaceImageId
            ? 'Replacing...'
            : 'Saving...'
          : replaceImageId
            ? 'Replace Image'
            : 'Save Image'}
      </button>
    </div>
  );
}
