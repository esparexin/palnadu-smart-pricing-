'use client';

import React from 'react';
import { CatalogueImage } from './catalogue-image';
import { GalleryArrowButton, GalleryThumbnailsRow } from './product-gallery-controls';
import { useGalleryZoomState } from './use-gallery-zoom';

export interface ProductGalleryZoomModalProps {
  open: boolean;
  images: Array<{ url: string; altText: string }>;
  productName: string;
  activeIndex: number;
  onSelectIndex: (nextIndex: number) => void;
  onClose: () => void;
}

/**
 * Clean viewport-centered image preview: clicking/tapping the image or backdrop dismisses
 * while multi-touch pinch zoom, pan, and horizontal swipe gestures remain protected.
 */
export function ProductGalleryZoomModal({
  open,
  images,
  productName,
  activeIndex,
  onSelectIndex,
  onClose,
}: ProductGalleryZoomModalProps) {
  const s = useGalleryZoomState({
    open,
    imagesCount: images.length,
    activeIndex,
    onSelectIndex,
    onClose,
  });

  if (!open || images.length === 0) return null;
  const hasMultiple = images.length > 1;

  return (
    <dialog
      ref={s.dialogRef}
      aria-label={`${productName} image preview, press Escape to close`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={
        hasMultiple
          ? (e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                onSelectIndex((activeIndex + 1) % images.length);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                onSelectIndex((activeIndex - 1 + images.length) % images.length);
              }
            }
          : undefined
      }
      className="fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none border-0 bg-slate-950/95 p-0 text-white"
    >
      <div
        className="flex h-full flex-col"
        onTouchStart={s.handleTouchStart}
        onTouchMove={s.handleTouchMove}
        onClick={s.handleStageClick}
      >
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
          <div
            ref={hasMultiple ? s.trackRef : undefined}
            onScroll={hasMultiple ? s.handleTrackScroll : undefined}
            className={
              hasMultiple && s.scale <= 1.05
                ? 'sq-no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto'
                : 'flex h-full w-full items-center justify-center overflow-hidden'
            }
          >
            {images.map((img, idx) => (
              <div
                key={idx}
                className={`flex h-full w-full shrink-0 items-center justify-center p-4 sm:p-8 ${
                  hasMultiple ? 'snap-center' : ''
                }`}
              >
                <span
                  style={
                    idx === activeIndex && s.scale > 1.05
                      ? {
                          transform: `translate3d(${s.pan.x}px, ${s.pan.y}px, 0) scale(${s.scale})`,
                        }
                      : undefined
                  }
                  className="relative block h-[72dvh] w-[min(92vw,840px)] cursor-zoom-out overflow-hidden rounded-xl bg-white p-3 transition-transform duration-150"
                >
                  <CatalogueImage
                    priority={idx === activeIndex}
                    sizes="(min-width: 900px) 840px, 92vw"
                    src={img.url}
                    alt={img.altText || `${productName} image ${idx + 1}`}
                    className="h-full w-full object-contain"
                  />
                </span>
              </div>
            ))}
          </div>

          {hasMultiple && (
            <>
              <GalleryArrowButton
                dark
                direction="prev"
                onClick={() => onSelectIndex((activeIndex - 1 + images.length) % images.length)}
              />
              <GalleryArrowButton
                dark
                direction="next"
                onClick={() => onSelectIndex((activeIndex + 1) % images.length)}
              />
            </>
          )}
        </div>

        {hasMultiple && (
          <GalleryThumbnailsRow
            dark
            images={images}
            productName={productName}
            selectedIndex={activeIndex}
            onSelect={onSelectIndex}
          />
        )}
      </div>
    </dialog>
  );
}
