'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useModalHistoryAndScrollLock } from '@palnadu/ui/use-modal-lifecycle';

function touchDistance(t1: React.Touch, t2: React.Touch): number {
  return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
}

export function useGalleryZoomState({
  open,
  imagesCount,
  activeIndex,
  onSelectIndex,
  onClose,
}: {
  open: boolean;
  imagesCount: number;
  activeIndex: number;
  onSelectIndex: (nextIndex: number) => void;
  onClose: () => void;
}) {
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
    if (!open || !el || imagesCount <= 1) return;
    el.scrollTo({ left: activeIndex * el.clientWidth, behavior: 'auto' });
  }, [open, activeIndex, imagesCount]);

  const handleTrackScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0 || scale > 1.05) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== activeIndex && idx >= 0 && idx < imagesCount) onSelectIndex(idx);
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

  return {
    dialogRef,
    trackRef,
    scale,
    pan,
    handleTrackScroll,
    handleTouchStart,
    handleTouchMove,
    handleStageClick,
  };
}
