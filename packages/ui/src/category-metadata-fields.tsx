'use client';

import React, { useRef, useState } from 'react';
import type { CategoryStatus } from '@palnadu/contracts';
import { fieldInputClass, FormField } from './form-field';

export function CategoryMetadataFields({
  isEditing,
  isSubmitting,
  description,
  imageUrl,
  displayOrder,
  status,
  uploadImage,
  onDescriptionChange,
  onImageUrlChange,
  onDisplayOrderChange,
  onStatusChange,
  onUploadError,
}: {
  isEditing: boolean;
  isSubmitting: boolean;
  description: string;
  imageUrl: string;
  displayOrder: number;
  status: CategoryStatus;
  uploadImage?: (file: File) => Promise<string>;
  onDescriptionChange: (next: string) => void;
  onImageUrlChange: (next: string) => void;
  onDisplayOrderChange: (next: number) => void;
  onStatusChange: (next: CategoryStatus) => void;
  onUploadError?: (msg: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadImage) return;
    setUploading(true);
    try {
      const url = await uploadImage(file);
      onImageUrlChange(url);
    } catch (err: unknown) {
      onUploadError?.(err instanceof Error ? err.message : 'Failed to upload category image.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <>
      <FormField id="cat-description" label="Description (optional)">
        {(controlProps) => (
          <textarea
            {...controlProps}
            disabled={isSubmitting}
            rows={2}
            value={description}
            onChange={(e) => onDescriptionChange(e.target.value)}
            placeholder="Brief description shown in category administration and discovery"
            className={fieldInputClass(false)}
          />
        )}
      </FormField>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField id="cat-order" label="Display Order">
          {(controlProps) => (
            <input
              {...controlProps}
              disabled={isSubmitting}
              type="number"
              min={0}
              max={10000}
              value={displayOrder}
              onChange={(e) =>
                onDisplayOrderChange(Math.max(0, Math.min(10000, Number(e.target.value) || 0)))
              }
              className={fieldInputClass(false)}
            />
          )}
        </FormField>

        {isEditing && (
          <FormField id="cat-status" label="Lifecycle Status">
            {(controlProps) => (
              <select
                {...controlProps}
                disabled={isSubmitting}
                value={status}
                onChange={(e) => onStatusChange(e.target.value as CategoryStatus)}
                className={fieldInputClass(false)}
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            )}
          </FormField>
        )}
      </div>

      <FormField id="cat-image-url" label="Category Image (optional)">
        {(controlProps) => (
          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                {...controlProps}
                disabled={isSubmitting || uploading}
                type="text"
                value={imageUrl}
                onChange={(e) => onImageUrlChange(e.target.value)}
                placeholder="https://... or upload an image"
                className={fieldInputClass(false, 'emerald', 'sm:flex-1')}
              />
              {uploadImage && (
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/avif"
                    onChange={handleFileChange}
                    className="sr-only"
                    aria-label="Upload category image"
                  />
                  <button
                    type="button"
                    disabled={isSubmitting || uploading}
                    onClick={() => fileRef.current?.click()}
                    className="touch-target shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {uploading ? 'Uploading...' : 'Upload'}
                  </button>
                </>
              )}
            </div>
            {imageUrl.trim() && (
              <div className="flex items-center gap-3">
                <img
                  src={imageUrl.trim()}
                  alt="Category preview"
                  className="h-12 w-12 rounded-lg border border-slate-200 object-cover bg-slate-50"
                />
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => onImageUrlChange('')}
                  className="text-xs font-medium text-red-600 hover:underline"
                >
                  Remove image
                </button>
              </div>
            )}
          </div>
        )}
      </FormField>
    </>
  );
}
