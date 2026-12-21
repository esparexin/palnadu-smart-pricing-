'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Pure snap-index calculator for horizontal scroll strips (`sq-snap-x`).
 * Computes the item closest to the leading scroll offset, clamping to the
 * final item when scrolled cleanly to the trailing edge.
 */
export function computeHorizontalSnapIndex(
  scrollLeft: number,
  clientWidth: number,
  scrollWidth: number,
  itemOffsets: readonly number[],
): number {
  if (itemOffsets.length <= 1 || clientWidth <= 0 || scrollWidth <= clientWidth) {
    return 0;
  }

  if (scrollLeft <= 1) {
    return 0;
  }

  if (scrollLeft + clientWidth >= scrollWidth - 2) {
    return itemOffsets.length - 1;
  }

  let closestIndex = 0;
  let smallestDistance = Number.POSITIVE_INFINITY;

  for (let index = 0; index < itemOffsets.length; index += 1) {
    const distance = Math.abs((itemOffsets[index] ?? 0) - scrollLeft);
    if (distance < smallestDistance) {
      smallestDistance = distance;
      closestIndex = index;
    }
  }

  return closestIndex;
}

/**
 * Tracks the active snapped item index of a horizontal scroll strip from real
 * `scrollLeft` geometry using a passive scroll listener throttled by rAF.
 */
export function useHorizontalScrollIndex<T extends HTMLElement = HTMLOListElement>(
  itemCount: number,
) {
  const containerRef = useRef<T | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || itemCount <= 1) {
      setActiveIndex(0);
      return;
    }

    let frameId: number | null = null;

    const syncIndex = () => {
      frameId = null;
      const children = Array.from(container.children) as HTMLElement[];
      if (children.length === 0) {
        setActiveIndex(0);
        return;
      }

      const originOffset = children[0]?.offsetLeft ?? 0;
      const offsets = children.map((child) => Math.max(0, child.offsetLeft - originOffset));
      const nextIndex = computeHorizontalSnapIndex(
        container.scrollLeft,
        container.clientWidth,
        container.scrollWidth,
        offsets,
      );

      setActiveIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    };

    const scheduleSync = () => {
      if (frameId !== null) return;
      frameId = window.requestAnimationFrame(syncIndex);
    };

    syncIndex();
    container.addEventListener('scroll', scheduleSync, { passive: true });

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleSync);
      observer.observe(container);
    }

    return () => {
      container.removeEventListener('scroll', scheduleSync);
      observer?.disconnect();
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [itemCount]);

  return { containerRef, activeIndex };
}
