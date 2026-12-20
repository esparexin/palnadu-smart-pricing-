'use client';

import React, { useEffect, useRef, useState } from 'react';
import { PRODUCT_IMAGE_LIMITS } from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';
import { resolveImagePreviewUrl, saveProductImageEntry } from './add-image-helpers';
import { AddImageFormActions, AddImageSourceFields } from './add-image-source-fields';

export interface AddImageFormProps {
  productId: string;
  imagesCount: number;
  onSuccess: () => void;
  onCancel: () => void;
  replaceImageId?: string;
  initialAltText?: string;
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);

    if (!replaceImageId && imagesCount >= PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT) {
      return setError(
        `Cannot upload: Product already has the maximum of ${PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} images.`,
      );
    }
    if (uploadMode === 'file' && !file) return setError('Please select an image file to upload.');
    if (uploadMode === 'url' && !url.trim()) return setError('Image URL is required.');

    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await saveProductImageEntry({
        productId,
        replaceImageId,
        uploadMode,
        file,
        url,
        altText,
        isPrimary,
        imagesCount,
      });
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

      <AddImageSourceFields
        uploadMode={uploadMode}
        onModeChange={setUploadMode}
        onFileSelect={setFile}
        url={url}
        onUrlChange={(next) => {
          setPreviewFailed(false);
          setUrl(next);
        }}
        activePreviewUrl={resolveImagePreviewUrl(uploadMode, filePreviewUrl, url)}
        altText={altText}
        onAltTextChange={setAltText}
        previewFailed={previewFailed}
        onPreviewError={() => setPreviewFailed(true)}
      />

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

      <AddImageFormActions
        replaceImageId={replaceImageId}
        isSubmitting={isSubmitting}
        onCancel={onCancel}
      />
    </form>
  );
}
