'use client';

import React, { useRef, useState } from 'react';
import { PRODUCT_IMAGE_LIMITS } from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { filterValidImageFiles } from '../../lib/image-clipboard';
import { type StagedImage, StagedImageCard } from './staged-image-card';

export type { StagedImage };

export interface NewProductImagesSectionProps {
  stagedImages: StagedImage[];
  onAddImages: (files: File[]) => void;
  onRemoveImage: (id: string) => void;
  onSetPrimary: (id: string) => void;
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
            <StagedImageCard
              key={img.id}
              img={img}
              disabled={disabled}
              onRemoveImage={onRemoveImage}
              onSetPrimary={onSetPrimary}
            />
          ))}
        </div>
      )}
    </div>
  );
}
