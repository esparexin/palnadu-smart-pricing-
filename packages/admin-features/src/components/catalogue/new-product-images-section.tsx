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
  onUpdateAltText: (id: string, altText: string) => void;
  disabled?: boolean;
}

export function NewProductImagesSection({
  stagedImages,
  onAddImages,
  onRemoveImage,
  onSetPrimary,
  onUpdateAltText,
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
      className={`space-y-3 rounded-lg transition ${
        isDragging ? 'bg-emerald-50/60 p-2 ring-2 ring-emerald-500 ring-dashed' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          {stagedImages.length}/{PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} selected (
          {PRODUCT_IMAGE_LIMITS.MIN_FOR_PUBLISHED}–{PRODUCT_IMAGE_LIMITS.MAX_PER_PRODUCT} required
          to publish; drop files or press Cmd/Ctrl+V to paste).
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
          className="touch-target rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-medium text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50"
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
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {stagedImages.map((img) => (
            <div
              key={img.id}
              className={`relative flex flex-col rounded-lg border p-2 ${
                img.isPrimary ? 'border-emerald-500 bg-emerald-50/20' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded bg-slate-100">
                <img
                  src={img.previewUrl}
                  alt={img.altText || img.file.name}
                  className="h-full w-full object-contain"
                />
                {img.isPrimary && (
                  <span className="absolute top-1 left-1 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    Primary
                  </span>
                )}
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onRemoveImage(img.id)}
                  aria-label="Remove image"
                  className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-slate-900/70 text-white hover:bg-red-600 disabled:opacity-50"
                >
                  &times;
                </button>
              </div>
              <div className="mt-1.5 space-y-1">
                <input
                  type="text"
                  placeholder="Alt description..."
                  value={img.altText}
                  disabled={disabled}
                  onChange={(e) => onUpdateAltText(img.id, e.target.value)}
                  className="w-full rounded border border-slate-200 px-2 py-1 text-xs focus:border-emerald-500 focus:outline-none"
                />
                <div className="flex items-center justify-between text-[11px]">
                  {!img.isPrimary ? (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onSetPrimary(img.id)}
                      className="font-medium text-emerald-700 hover:text-emerald-900 disabled:opacity-50"
                    >
                      Make Primary
                    </button>
                  ) : (
                    <span className="font-semibold text-emerald-700">Primary</span>
                  )}
                  <span className="text-slate-400">
                    {img.status === 'uploading'
                      ? 'Uploading...'
                      : img.status === 'success'
                        ? 'Uploaded'
                        : img.status === 'error'
                          ? 'Failed'
                          : `${(img.file.size / 1024).toFixed(0)} KB`}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
