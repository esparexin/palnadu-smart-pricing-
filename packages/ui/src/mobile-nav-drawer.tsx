'use client';

import React, { useId, useRef } from 'react';
import { useAnimatedDrawerState, useModalHistoryAndScrollLock } from './use-modal-lifecycle';

export interface MobileNavDrawerProps {
  open: boolean;
  title?: string;
  side?: 'left' | 'right';
  id?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/**
 * Top-layer mobile navigation drawer using native `<dialog>.showModal()`.
 * Smoothly animates both open and close using CSS motion tokens, handles outside tap,
 * Escape, browser/device Back, background scroll lock, scrollY, and focus restoration.
 */
export function MobileNavDrawer({
  open,
  title = 'Menu',
  side = 'right',
  id,
  onClose,
  children,
}: MobileNavDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const suppressBackRef = useRef(false);
  const titleId = useId();
  const modalId = useId();

  useModalHistoryAndScrollLock({ open, modalId, onBackRequest: onClose, suppressBackRef });
  const { closing, finalizeClose } = useAnimatedDrawerState(open, dialogRef, panelRef);

  const handleCloseAction = () => {
    if (!closing) onClose();
  };

  const handlePanelClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target;
    if (target instanceof HTMLElement && target.closest('a[href]')) {
      suppressBackRef.current = true;
    }
  };

  return (
    <dialog
      ref={dialogRef}
      id={id}
      data-side={side}
      data-state={closing ? 'closing' : open ? 'open' : 'closed'}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        handleCloseAction();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) handleCloseAction();
      }}
      className="sq-drawer fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none border-0 bg-transparent p-0 text-ink"
    >
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) handleCloseAction();
        }}
        className={`flex h-full w-full ${side === 'left' ? 'justify-start' : 'justify-end'}`}
      >
        <div
          ref={panelRef}
          onClickCapture={handlePanelClickCapture}
          onAnimationEnd={(e) => {
            if (closing && e.target === panelRef.current) finalizeClose();
          }}
          className={`sq-drawer-panel flex h-full w-[min(20rem,85dvw)] flex-col overflow-y-auto overscroll-contain bg-surface-card ${
            side === 'left' ? 'border-r border-line' : 'border-l border-line'
          }`}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
            <h2 id={titleId} className="text-base font-bold text-ink">
              {title}
            </h2>
            <button
              type="button"
              onClick={handleCloseAction}
              aria-label="Close navigation menu"
              className="touch-target rounded-md text-ink-muted hover:bg-surface hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
          <div className="flex-1 p-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
        </div>
      </div>
    </dialog>
  );
}
