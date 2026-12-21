'use client';

import React, { useEffect, useRef, useState } from 'react';
import { CatalogueImage } from './catalogue-image';
import { GalleryArrowButton, GalleryThumbnailsRow } from './product-gallery-controls';
import { ProductGalleryZoomModal } from './product-gallery-zoom';

export interface ProductGalleryProps {
  images: Array<{ url: string; altText: string; isPrimary: boolean }>;
  productName: string;
}

/**
 * Swipeable product gallery with vertically centered arrows and separate thumbnail row below
 * the image frame so product details are never obscured.
 */
export function ProductGallery({ images, productName }: ProductGalleryProps) {
  const primaryIdx = Math.max(
    0,
    images.findIndex((img) => img.isPrimary),
  );
  const [selectedIndex, setSelectedIndex] = useState(primaryIdx);
  const [zoomOpen, setZoomOpen] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);
  const targetIndexRef = useRef<number | null>(null);
  const hasMultiple = images.length > 1;

  useEffect(() => {
    const el = trackRef.current;
    if (!el || !hasMultiple || primaryIdx === 0) return;
    el.scrollTo({ left: primaryIdx * el.clientWidth, behavior: 'auto' });
  }, [hasMultiple, primaryIdx]);

  const selectSlide = (nextIdx: number) => {
    const bounded = Math.max(0, Math.min(images.length - 1, nextIdx));
    setSelectedIndex(bounded);
    const el = trackRef.current;
    if (!el) return;
    targetIndexRef.current = bounded;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({ left: bounded * el.clientWidth, behavior: reduceMotion ? 'auto' : 'smooth' });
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

  return (
    <div className="space-y-2.5">
      <div className="relative aspect-[4/3] max-h-[320px] w-full overflow-hidden rounded-xl border border-line bg-white sm:max-h-[400px] lg:aspect-[5/4] lg:max-h-[440px]">
        {images.length === 0 ? (
          <div className="flex h-full w-full items-center justify-center p-3 text-slate-300">
            <svg
              className="h-12 w-12"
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
        ) : (
          <div
            ref={hasMultiple ? trackRef : undefined}
            onScroll={hasMultiple ? handleTrackScroll : undefined}
            onKeyDown={
              hasMultiple
                ? (e) => {
                    if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      selectSlide((selectedIndex + 1) % images.length);
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      selectSlide((selectedIndex - 1 + images.length) % images.length);
                    }
                  }
                : undefined
            }
            tabIndex={hasMultiple ? 0 : undefined}
            role={hasMultiple ? 'region' : undefined}
            aria-roledescription={hasMultiple ? 'carousel' : undefined}
            aria-label={hasMultiple ? `${productName} image gallery` : undefined}
            className={
              hasMultiple
                ? 'sq-no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto scroll-smooth motion-reduce:scroll-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus'
                : 'h-full w-full'
            }
          >
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label={`Enlarge ${img.altText || `${productName}${hasMultiple ? ` image ${idx + 1}` : ''}`}`}
                className={`flex h-full w-full shrink-0 cursor-zoom-in items-center justify-center p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-focus ${
                  hasMultiple ? 'snap-center' : ''
                }`}
              >
                <span className="relative block h-full w-full">
                  <CatalogueImage
                    priority={idx === primaryIdx}
                    sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 94vw"
                    src={img.url}
                    alt={img.altText || `${productName}${hasMultiple ? ` view ${idx + 1}` : ''}`}
                    className="h-full w-full object-contain"
                  />
                </span>
              </button>
            ))}
          </div>
        )}

        {hasMultiple && (
          <>
            <GalleryArrowButton
              direction="prev"
              onClick={() => selectSlide((selectedIndex - 1 + images.length) % images.length)}
            />
            <GalleryArrowButton
              direction="next"
              onClick={() => selectSlide((selectedIndex + 1) % images.length)}
            />
          </>
        )}
      </div>

      {hasMultiple && (
        <GalleryThumbnailsRow
          images={images}
          productName={productName}
          selectedIndex={selectedIndex}
          onSelect={selectSlide}
        />
      )}

      <ProductGalleryZoomModal
        open={zoomOpen}
        images={images}
        productName={productName}
        activeIndex={selectedIndex}
        onSelectIndex={selectSlide}
        onClose={() => setZoomOpen(false)}
      />
    </div>
  );
}
