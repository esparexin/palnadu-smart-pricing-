'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { useModalHistoryAndScrollLock } from '@palnadu/ui/use-modal-lifecycle';
import { CatalogueImage } from './catalogue-image';
import { GalleryArrowButton, GalleryThumbnailsRow } from './product-gallery-controls';

export interface ProductGalleryZoomModalProps {
  open: boolean;
  images: Array<{ url: string; altText: string }>;
  productName: string;
  activeIndex: number;
  onSelectIndex: (nextIndex: number) => void;
  onClose: () => void;
}

function touchDistance(t1: React.Touch, t2: React.Touch): number {
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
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
  const dialogRef = useRef<HTMLDialogElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const modalId = useId();
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const gestureRef = useRef({
    startX: 0,
    startY: 0,
    startScrollLeft: 0,
    panStartX: 0,
    panStartY: 0,
    pinchStartDist: 0,
    pinchStartScale: 1,
    moved: false,
    hadPinch: false,
  });

  useModalHistoryAndScrollLock({ open, modalId, onBackRequest: onClose });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setScale(1);
      setPan({ x: 0, y: 0 });
      if (document.activeElement instanceof HTMLElement) {
        previousFocusRef.current = document.activeElement;
      }
      if (dialog.isConnected && !dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev?.isConnected) prev.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    setScale(1);
    setPan({ x: 0, y: 0 });
    const el = trackRef.current;
    if (!open || !el || images.length <= 1) return;
    el.scrollTo({ left: activeIndex * el.clientWidth, behavior: 'auto' });
  }, [open, activeIndex, images.length]);

  if (!open || images.length === 0) return null;
  const hasMultiple = images.length > 1;

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0 || scale > 1.05) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIndex && idx >= 0 && idx < images.length) onSelectIndex(idx);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (e.touches.length >= 2 && e.touches[0] && e.touches[1]) {
      g.hadPinch = true;
      g.moved = true;
      g.pinchStartDist = touchDistance(e.touches[0], e.touches[1]);
      g.pinchStartScale = scale;
      return;
    }
    const t = e.touches[0];
    if (!t) return;
    g.hadPinch = false;
    g.moved = false;
    g.startX = t.clientX;
    g.startY = t.clientY;
    g.startScrollLeft = trackRef.current?.scrollLeft ?? 0;
    g.panStartX = pan.x;
    g.panStartY = pan.y;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const g = gestureRef.current;
    if (e.touches.length >= 2 && e.touches[0] && e.touches[1] && g.pinchStartDist > 0) {
      const nextScale = Math.min(
        3,
        Math.max(
          1,
          g.pinchStartScale * (touchDistance(e.touches[0], e.touches[1]) / g.pinchStartDist),
        ),
      );
      setScale(nextScale);
      if (nextScale <= 1.05) setPan({ x: 0, y: 0 });
      g.moved = true;
      g.hadPinch = true;
      return;
    }
    const t = e.touches[0];
    if (!t) return;
    const dx = t.clientX - g.startX;
    const dy = t.clientY - g.startY;
    if (Math.hypot(dx, dy) > 8) g.moved = true;
    if (scale > 1.05) setPan({ x: g.panStartX + dx, y: g.panStartY + dy });
  };

  const handleStageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[data-gallery-control="true"]')) return;
    const g = gestureRef.current;
    const scrollDelta = Math.abs((trackRef.current?.scrollLeft ?? 0) - g.startScrollLeft);
    if (g.moved || g.hadPinch || scrollDelta > 8) {
      g.moved = false;
      g.hadPinch = false;
      return;
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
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
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onClick={handleStageClick}
      >
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
          <div
            ref={hasMultiple ? trackRef : undefined}
            onScroll={hasMultiple ? handleTrackScroll : undefined}
            className={
              hasMultiple && scale <= 1.05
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
                    idx === activeIndex && scale > 1.05
                      ? { transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale})` }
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
