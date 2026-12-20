'use client';

import React, { useState } from 'react';
import { CatalogueImage } from './catalogue-image';

export interface ProductGalleryProps {
  images: Array<{ url: string; altText: string; isPrimary: boolean }>;
  productName: string;
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const primaryIdx = images.findIndex((img) => img.isPrimary);
  const [selectedIndex, setSelectedIndex] = useState(primaryIdx >= 0 ? primaryIdx : 0);

  const currentImage = images[selectedIndex];

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        {currentImage ? (
          <CatalogueImage
            priority
            sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 94vw"
            src={currentImage.url}
            alt={currentImage.altText || productName}
            className="h-full w-full object-contain"
          />
        ) : (
          <svg
            className="h-14 w-14 text-slate-300"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        )}
      </div>

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`View image ${idx + 1} of ${images.length}`}
              aria-pressed={selectedIndex === idx}
              onClick={() => setSelectedIndex(idx)}
              className={`relative h-14 w-14 min-h-[44px] min-w-[44px] shrink-0 overflow-hidden rounded-lg border-2 bg-white p-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                selectedIndex === idx
                  ? 'border-blue-600'
                  : 'border-slate-200 opacity-75 hover:opacity-100'
              }`}
            >
              <CatalogueImage
                sizes="56px"
                src={img.url}
                alt={img.altText || `${productName} image ${idx + 1}`}
                className="h-full w-full object-contain"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
