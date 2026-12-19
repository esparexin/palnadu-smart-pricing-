'use client';

import React, { useRef, useState } from 'react';
import { PRODUCT_IMAGE_LIMITS } from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { filterValidImageFiles } from '../../lib/image-clipboard';

export interface StagedImage {
  id: string;
  file: File;
  previewUrl: string;
  altText: string;
  isPrimary: boolean;
  status: 'pending' | 'uploading' | 'success' | 'error';
  errorMessage?: string;
}

export interface NewProductImagesSectionProps {
  stagedImages: StagedImage[];
  onAddImages: (files: File[]) => void;
  onRemoveImage: (id: string) => void;
  onSetPrimary: (id: string) => void;
  onUpdateAltText?: (id: string, altText: string) => void;
  disabled?: boolean;
}

export function NewProductImagesSection({
  stagedImages,
  onAddImages,
  onRemoveImage,
  onSetPrimary,
  disabled = false,
}: NewProductImagesSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectionNotice, setSelectionNotice] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const atMax = stagedImages.length >= PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT;

  const processFiles = (files: readonly File[]) => {
    if (files.length === 0) return;
    const { validFiles, notice } = filterValidImageFiles(files, stagedImages.length);
    setSelectionNotice(notice);
    if (validFiles.length > 0) onAddImages(validFiles);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    processFiles(Array.from(e.target.files));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div
      onDragOver={(e) => {
        if (disabled || atMax) return;
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        if (disabled || atMax) return;
        processFiles(Array.from(e.dataTransfer.files));
      }}
      className={`space-y-2 rounded-lg transition ${
        isDragging ? 'bg-emerald-50/60 p-2 ring-2 ring-emerald-500 ring-dashed' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-600">
          <span className="font-semibold text-slate-700">Images</span>{' '}
          <span className="text-slate-500">
            ({stagedImages.length}/{PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} · drop or Cmd/Ctrl+V to
            paste; {PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED}+ to publish)
          </span>
        </p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleFileChange}
          disabled={disabled || atMax}
          className="hidden"
          id="staged-image-input"
        />
        <button
          type="button"
          disabled={disabled || atMax}
          onClick={() => fileInputRef.current?.click()}
          className="touch-target rounded-lg border border-slate-300 bg-white px-3 py-1 font-medium text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          + Choose Images
        </button>
      </div>

      {selectionNotice && (
        <InlineAlert
          tone="warning"
          message={selectionNotice}
          onDismiss={() => setSelectionNotice(null)}
        />
      )}

      {stagedImages.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {stagedImages.map((img) => (
            <div
              key={img.id}
              className={`relative w-28 shrink-0 rounded-lg border p-1.5 ${
                img.isPrimary ? 'border-emerald-500 bg-emerald-50/20' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="relative flex h-16 w-full items-center justify-center overflow-hidden rounded bg-slate-100">
                <img
                  src={img.previewUrl}
                  alt={img.altText || img.file.name}
                  className="h-full w-full object-contain"
                />
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRemoveImage(img.id)}
                  aria-label="Remove image"
                  className="absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900/70 text-xs text-white hover:bg-red-600 disabled:opacity-50"
                >
                  &times;
                </button>
              </div>
              <div className="mt-1 flex items-center justify-between gap-1 text-[10px]">
                {!img.isPrimary ? (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onSetPrimary(img.id)}
                    className="font-medium text-emerald-700 hover:text-emerald-900 disabled:opacity-50"
                  >
                    Set Primary
                  </button>
                ) : (
                  <span className="font-semibold text-emerald-700">Primary</span>
                )}
                <span className="text-slate-400">
                  {img.status === 'uploading'
                    ? '...'
                    : img.status === 'success'
                      ? 'OK'
                      : img.status === 'error'
                        ? 'Err'
                        : `${(img.file.size / 1024).toFixed(0)}KB`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
