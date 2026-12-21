'use client';

import type React from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

const MODAL_HISTORY_KEY = 'sqModalId';

function readHistoryObject(): Record<string, unknown> {
  const st = window.history.state;
  return st && typeof st === 'object' ? (st as Record<string, unknown>) : {};
}

function isModalStateActive(modalId: string): boolean {
  return readHistoryObject()[MODAL_HISTORY_KEY] === modalId;
}

function clearModalStateKey(): void {
  const next = { ...readHistoryObject() };
  if (!(MODAL_HISTORY_KEY in next)) return;
  delete next[MODAL_HISTORY_KEY];
  window.history.replaceState(next, '');
}

function readAnimationMs(el: HTMLElement | null): number {
  if (!el || typeof window === 'undefined') return 0;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
  const raw = window.getComputedStyle(el).animationDuration;
  const ms = raw.endsWith('ms') ? parseFloat(raw) : parseFloat(raw) * 1000;
  return Number.isFinite(ms) && ms > 1 ? ms : 0;
}

/**
 * Coordinates background scroll locking, scrollY preservation, and browser/device
 * Back-button (popstate) dismissal for open drawers and modal dialogs.
 */
export function useModalHistoryAndScrollLock({
  open,
  modalId,
  onBackRequest,
  suppressBackRef,
}: {
  open: boolean;
  modalId: string;
  onBackRequest: () => boolean | void;
  suppressBackRef?: React.RefObject<boolean>;
}): void {
  const onBackRef = useRef(onBackRequest);
  onBackRef.current = onBackRequest;
  const pendingBackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    if (suppressBackRef) suppressBackRef.current = false;
    if (pendingBackTimerRef.current !== null) {
      window.clearTimeout(pendingBackTimerRef.current);
      pendingBackTimerRef.current = null;
    }
    const savedScrollY = window.scrollY;
    const openedHref = window.location.href;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    let closedByPopstate = false;
    const pushModalState = () => {
      if (!isModalStateActive(modalId)) {
        window.history.pushState({ ...readHistoryObject(), [MODAL_HISTORY_KEY]: modalId }, '');
      }
    };
    pushModalState();

    const handlePopState = () => {
      if (isModalStateActive(modalId)) return;
      if (onBackRef.current() === false) return pushModalState();
      closedByPopstate = true;
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      document.documentElement.style.overflow = prevOverflow;
      if (Math.abs(window.scrollY - savedScrollY) > 1) window.scrollTo(0, savedScrollY);
      if (closedByPopstate || !isModalStateActive(modalId)) return;
      if (suppressBackRef?.current || window.location.href !== openedHref)
        return clearModalStateKey();
      pendingBackTimerRef.current = window.setTimeout(() => {
        pendingBackTimerRef.current = null;
        if (
          !suppressBackRef?.current &&
          window.location.href === openedHref &&
          isModalStateActive(modalId)
        )
          window.history.back();
      }, 0);
    };
  }, [open, modalId, suppressBackRef]);
}

/** Manages smooth open/exit animation state and focus restoration for a drawer `<dialog>`. */
export function useAnimatedDrawerState(
  open: boolean,
  dialogRef: React.RefObject<HTMLDialogElement | null>,
  panelRef: React.RefObject<HTMLDivElement | null>,
) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [closing, setClosing] = useState(false);
  const clearTimer = useCallback(() => {
    if (closeTimerRef.current === null) return;
    window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  }, []);

  const finalizeClose = useCallback(() => {
    clearTimer();
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    setClosing(false);
    const prev = previousFocusRef.current;
    previousFocusRef.current = null;
    const active = document.activeElement;
    const activeInside = !active || active === document.body || Boolean(dialog?.contains(active));
    if (activeInside && prev?.isConnected) prev.focus({ preventScroll: true });
  }, [clearTimer, dialogRef]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      clearTimer();
      setClosing(false);
      if (dialog.isConnected && !dialog.open) {
        if (document.activeElement instanceof HTMLElement)
          previousFocusRef.current = document.activeElement;
        dialog.showModal();
      }
    } else if (dialog.open) {
      setClosing(true);
    }
  }, [open, clearTimer, dialogRef]);

  useEffect(() => {
    if (!closing) return;
    const ms = readAnimationMs(panelRef.current);
    if (ms <= 0) return finalizeClose();
    closeTimerRef.current = window.setTimeout(finalizeClose, ms + 40);
    return clearTimer;
  }, [closing, clearTimer, finalizeClose, panelRef]);

  return { closing, finalizeClose };
}
