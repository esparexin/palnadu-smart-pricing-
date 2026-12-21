'use client';

import React, { useRef, useState } from 'react';
import { fieldInputClass, FormField } from './form-field';

export function CategoryImageField({
  isSubmitting,
  imageUrl,
  uploadImage,
  onImageUrlChange,
  onUploadError,
}: {
  isSubmitting: boolean;
  imageUrl: string;
  uploadImage?: (file: File) => Promise<string>;
  onImageUrlChange: (next: string) => void;
  onUploadError?: (msg: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !uploadImage) return;
    setUploading(true);
    try {
      onImageUrlChange(await uploadImage(file));
    } catch (err: unknown) {
      onUploadError?.(err instanceof Error ? err.message : 'Failed to upload category image.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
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
                className="h-12 w-12 rounded-lg border border-slate-200 bg-slate-50 object-cover"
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
  );
}
