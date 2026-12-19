'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PRODUCT_IMAGE_LIMITS } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';

export interface AddImageFormProps {
  productId: string;
  imagesCount: number;
  onSuccess: () => void;
  onCancel: () => void;
  replaceImageId?: string;
  initialAltText?: string;
}

function resolvePreviewUrl(
  uploadMode: 'file' | 'url',
  filePreviewUrl: string | null,
  rawUrl: string,
): string | null {
  if (uploadMode === 'file') return filePreviewUrl;
  const trimmed = rawUrl.trim();
  return /^https?:\/\/.+/i.test(trimmed) ? trimmed : null;
}

function ImagePreviewBox({
  src,
  alt,
  failed,
  onError,
}: {
  src: string | null;
  alt: string;
  failed: boolean;
  onError: () => void;
}) {
  if (!src) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-2">
      <p className="mb-1.5 text-[11px] font-medium text-slate-500">Preview</p>
      {failed ? (
        <p className="py-4 text-center text-xs text-amber-700">
          Preview could not load (the URL may block cross-origin embeds or be unreachable).
        </p>
      ) : (
        <div className="flex h-36 w-full items-center justify-center overflow-hidden rounded bg-slate-100">
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={onError}
            className="h-full w-full object-contain"
          />
        </div>
      )}
    </div>
  );
}

export function AddImageForm({
  productId,
  imagesCount,
  onSuccess,
  onCancel,
  replaceImageId,
  initialAltText = '',
}: AddImageFormProps) {
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState('');
  const [altText, setAltText] = useState(initialAltText);
  const [isPrimary, setIsPrimary] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLock = useRef(false);
  const activity = useWorkflowActivity(isSubmitting);
  const [error, setError] = useState<string | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  useEffect(() => {
    setPreviewFailed(false);
    if (!file) {
      setFilePreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setFilePreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const activePreviewUrl = resolvePreviewUrl(uploadMode, filePreviewUrl, url);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);

    if (!replaceImageId && imagesCount >= PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT) {
      setError(
        `Cannot upload: Product already has the maximum of ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images.`,
      );
      return;
    }

    if (uploadMode === 'file' && !file) {
      setError('Please select an image file to upload.');
      return;
    }
    if (uploadMode === 'url' && !url.trim()) {
      setError('Image URL is required.');
      return;
    }

    submitLock.current = true;
    setIsSubmitting(true);
    try {
      if (replaceImageId) {
        if (uploadMode === 'file' && file) {
          await apiClient.media.replaceProductImage(productId, replaceImageId, file, {
            altText: altText.trim(),
          });
        } else {
          await apiClient.catalogue.updateImage(productId, replaceImageId, {
            url: url.trim(),
            altText: altText.trim(),
          });
        }
      } else {
        if (uploadMode === 'file' && file) {
          await apiClient.media.uploadProductImage(productId, file, {
            altText: altText.trim(),
            isPrimary,
          });
        } else {
          await apiClient.catalogue.createImage(productId, {
            url: url.trim(),
            altText: altText.trim(),
            isPrimary,
            sortOrder: imagesCount,
            rightsStatus: 'manual_upload',
          });
        }
      }
      onSuccess();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save image');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onChangeCapture={activity.markDirty}
      onSubmit={handleSubmit}
      className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3"
    >
      <div className="font-semibold text-xs text-slate-700">
        {replaceImageId ? 'Replace Image' : 'Add New Image'}
      </div>

      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}

      <div className="flex gap-2 border-b border-slate-200 pb-2 text-xs">
        <button
          type="button"
          onClick={() => setUploadMode('file')}
          className={`touch-target rounded px-3 py-1 font-medium ${
            uploadMode === 'file' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'
          }`}
        >
          Upload Image File
        </button>
        <button
          type="button"
          onClick={() => setUploadMode('url')}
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
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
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
              onChange={(e) => {
                setPreviewFailed(false);
                setUrl(e.target.value);
              }}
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
        onError={() => setPreviewFailed(true)}
      />

      <FormField id="img-alt" label="Alt Text / Description">
        {(controlProps) => (
          <input
            {...controlProps}
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Front angle view of dome camera"
            className={fieldInputClass(false, 'emerald', 'bg-white')}
          />
        )}
      </FormField>

      {!replaceImageId && (
        <div className="flex items-center gap-2">
          <input
            id="img-primary"
            type="checkbox"
            checked={isPrimary}
            onChange={(e) => setIsPrimary(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <label htmlFor="img-primary" className="text-xs font-medium text-slate-700">
            Set as primary catalogue cover image
          </label>
        </div>
      )}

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
    </form>
  );
}
