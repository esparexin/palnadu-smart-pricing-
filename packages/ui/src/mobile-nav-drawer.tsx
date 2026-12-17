'use client';

import React, { useEffect, useId, useRef } from 'react';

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
 * Kept mounted so CSS `@starting-style` and `transition-behavior: allow-discrete`
 * animate both opening and closing smoothly without trapping body scroll.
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
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      id={id}
      data-side={side}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="sq-drawer fixed inset-0 m-0 h-[100dvh] max-h-none w-full max-w-none border-0 bg-transparent p-0 text-slate-900"
    >
      <div className={`flex h-full w-full ${side === 'left' ? 'justify-start' : 'justify-end'}`}>
        <div className="sq-drawer-panel flex h-full w-[min(20rem,85dvw)] flex-col overflow-y-auto overscroll-contain bg-white shadow-2xl">
          <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 id={titleId} className="text-base font-bold text-slate-900">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close navigation menu"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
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
