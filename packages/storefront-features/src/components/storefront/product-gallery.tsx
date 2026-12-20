'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CatalogueImage } from './catalogue-image';

export interface ProductGalleryProps {
  images: Array<{ url: string; altText: string; isPrimary: boolean }>;
  productName: string;
}

function GalleryFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center p-3">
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
    </div>
  );
}

function GalleryToolbar({
  images,
  productName,
  selectedIndex,
  onSelect,
}: {
  images: ProductGalleryProps['images'];
  productName: string;
  selectedIndex: number;
  onSelect: (idx: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
        {images.map((img, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`View image ${idx + 1} of ${images.length}`}
            aria-pressed={selectedIndex === idx}
            onClick={() => onSelect(idx)}
            className={`relative h-14 w-14 min-h-[44px] min-w-[44px] shrink-0 overflow-hidden rounded-lg border-2 bg-surface-card p-1 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus ${
              selectedIndex === idx ? 'border-accent' : 'border-line opacity-75 hover:opacity-100'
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
      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label="Previous image"
          onClick={() => onSelect((selectedIndex - 1 + images.length) % images.length)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-line bg-surface-card text-sm font-semibold text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
        >
          &lsaquo;
        </button>
        <span className="min-w-[2.5rem] text-center text-xs font-medium text-ink-muted">
          {selectedIndex + 1}/{images.length}
        </span>
        <button
          type="button"
          aria-label="Next image"
          onClick={() => onSelect((selectedIndex + 1) % images.length)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-line bg-surface-card text-sm font-semibold text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
        >
          &rsaquo;
        </button>
      </div>
    </div>
  );
}

export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const primaryIdx = Math.max(
    0,
    images.findIndex((img) => img.isPrimary),
  );
  const [selectedIndex, setSelectedIndex] = useState(primaryIdx);
  const trackRef = useRef<HTMLDivElement>(null);
  const targetIndexRef = useRef<number | null>(null);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || images.length <= 1 || primaryIdx === 0) return;
    el.scrollTo({ left: primaryIdx * el.clientWidth, behavior: 'auto' });
  }, [images.length, primaryIdx]);

  const selectSlide = (nextIdx: number) => {
    const bounded = Math.max(0, Math.min(images.length - 1, nextIdx));
    setSelectedIndex(bounded);
    const el = trackRef.current;
    if (!el) return;
    targetIndexRef.current = bounded;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({
      left: bounded * el.clientWidth,
      behavior: reduceMotion ? 'auto' : 'smooth',
    });
  };

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (targetIndexRef.current !== null) {
      if (idx === targetIndexRef.current) targetIndexRef.current = null;
      return;
    }
    if (idx !== selectedIndex && idx >= 0 && idx < images.length) setSelectedIndex(idx);
  };

  const handleTrackKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectSlide((selectedIndex + 1) % images.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectSlide((selectedIndex - 1 + images.length) % images.length);
    }
  };

  const singleImage = images[selectedIndex];

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-line bg-surface-card shadow-sm">
        {images.length === 0 || !singleImage ? (
          <GalleryFallback />
        ) : images.length === 1 ? (
          <div className="flex h-full w-full items-center justify-center p-3">
            <CatalogueImage
              priority
              sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 94vw"
              src={singleImage.url}
              alt={singleImage.altText || productName}
              className="h-full w-full object-contain"
            />
          </div>
        ) : (
          <div
            ref={trackRef}
            onScroll={handleTrackScroll}
            onKeyDown={handleTrackKeyDown}
            tabIndex={0}
            role="region"
            aria-roledescription="carousel"
            aria-label={`${productName} image gallery`}
            className="flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth motion-reduce:scroll-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {images.map((img, idx) => (
              <div
                key={idx}
                className="flex h-full w-full shrink-0 snap-center items-center justify-center p-3"
              >
                <CatalogueImage
                  priority={idx === primaryIdx}
                  sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 94vw"
                  src={img.url}
                  alt={img.altText || `${productName} view ${idx + 1}`}
                  className="h-full w-full object-contain"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {images.length > 1 && (
        <GalleryToolbar
          images={images}
          productName={productName}
          selectedIndex={selectedIndex}
          onSelect={selectSlide}
        />
      )}
    </div>
  );
}
