'use client';

import { useEffect, useRef, useState } from 'react';

export function useProductGallery(
  images: Array<{ url: string; altText: string; isPrimary: boolean }>,
) {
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
    if (el && hasMultiple && primaryIdx !== 0) {
      el.scrollTo({ left: primaryIdx * el.clientWidth, behavior: 'auto' });
    }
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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      selectSlide((selectedIndex + 1) % images.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      selectSlide((selectedIndex - 1 + images.length) % images.length);
    }
  };

  return {
    primaryIdx,
    selectedIndex,
    zoomOpen,
    setZoomOpen,
    trackRef,
    hasMultiple,
    selectSlide,
    handleTrackScroll,
    handleKeyDown,
  };
}
