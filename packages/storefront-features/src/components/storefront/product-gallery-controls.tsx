'use client';

import React from 'react';
import { CatalogueImage } from './catalogue-image';

export function GalleryArrowButton({
  direction,
  onClick,
  dark = false,
}: {
  direction: 'prev' | 'next';
  onClick: () => void;
  dark?: boolean;
}) {
  const isPrev = direction === 'prev';
  return (
    <button
      type="button"
      data-gallery-control="true"
      aria-label={isPrev ? 'Previous image' : 'Next image'}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`sq-press touch-target absolute top-1/2 z-10 h-11 w-11 min-h-[44px] min-w-[44px] -translate-y-1/2 rounded-full border backdrop-blur-xs focus-visible:outline-none focus-visible:ring-2 ${
        dark
          ? 'border-white/25 bg-slate-900/75 text-white hover:bg-slate-900 focus-visible:ring-white'
          : 'border-line/80 bg-surface-card/90 text-ink shadow-xs hover:bg-surface-card focus-visible:ring-accent-focus'
      } ${isPrev ? (dark ? 'left-2 sm:left-5' : 'left-2') : dark ? 'right-2 sm:right-5' : 'right-2'}`}
    >
      <svg
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d={isPrev ? 'M15 19l-7-7 7-7' : 'M9 5l7 7-7 7'}
        />
      </svg>
    </button>
  );
}

/** Synchronized thumbnail strip rendered separately below the main image without obscuring details. */
export function GalleryThumbnailsRow({
  images,
  productName,
  selectedIndex,
  onSelect,
  dark = false,
}: {
  images: Array<{ url: string; altText: string }>;
  productName: string;
  selectedIndex: number;
  onSelect: (index: number) => void;
  dark?: boolean;
}) {
  return (
    <div
      className={
        dark
          ? 'flex shrink-0 justify-center px-3 py-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]'
          : 'sq-no-scrollbar flex max-w-full items-center gap-2 overflow-x-auto pb-0.5'
      }
    >
      {images.map((img, idx) => {
        const active = selectedIndex === idx;
        return (
          <button
            key={idx}
            type="button"
            data-gallery-control="true"
            aria-label={`View image ${idx + 1}`}
            aria-pressed={active}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(idx);
            }}
            className={`relative h-14 w-14 min-h-[44px] min-w-[44px] shrink-0 overflow-hidden rounded-lg border-2 bg-white p-1 transition focus-visible:outline-none focus-visible:ring-2 ${
              dark ? 'focus-visible:ring-white' : 'focus-visible:ring-accent-focus'
            } ${
              active
                ? dark
                  ? 'border-white ring-2 ring-white/40'
                  : 'border-accent'
                : dark
                  ? 'border-transparent opacity-60 hover:opacity-100'
                  : 'border-line opacity-75 hover:opacity-100'
            }`}
          >
            <span className="relative block h-full w-full">
              <CatalogueImage
                sizes="64px"
                src={img.url}
                alt={img.altText || `${productName} thumbnail ${idx + 1}`}
                className="h-full w-full object-contain"
              />
            </span>
          </button>
        );
      })}
    </div>
  );
}
