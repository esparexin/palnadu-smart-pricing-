'use client';

import React from 'react';

export interface StagedImage {
  id: string;
  file: File;
  previewUrl: string;
  altText: string;
  isPrimary: boolean;
  status: 'pending' | 'uploading' | 'success' | 'error';
  errorMessage?: string;
}

export function StagedImageCard({
  img,
  disabled,
  onRemoveImage,
  onSetPrimary,
}: {
  img: StagedImage;
  disabled: boolean;
  onRemoveImage: (id: string) => void;
  onSetPrimary: (id: string) => void;
}) {
  return (
    <div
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
  );
}
