'use client';

import React from 'react';
import {
  DIALOG_SIZE_CLASS,
  MOBILE_SHEET_DIALOG_CLASS,
  type WorkflowDialogSize,
} from './workflow-dialog-controls';

export function dialogClassName(mobileSheet: boolean, size: WorkflowDialogSize): string {
  const align = mobileSheet && size !== 'full' ? MOBILE_SHEET_DIALOG_CLASS : 'm-auto';
  return `${align} overflow-hidden overscroll-contain backdrop:overscroll-contain bg-surface-card p-0 text-ink backdrop:bg-slate-900/50 ${DIALOG_SIZE_CLASS[size]}`;
}

export function bodyClassName(size: WorkflowDialogSize, hasFooter: boolean): string {
  const flexClass = size === 'full' ? 'flex-1' : '';
  const bottomPad = hasFooter ? '' : 'pb-[max(1rem,env(safe-area-inset-bottom))]';
  return `min-h-0 overflow-y-auto overscroll-contain p-4 sm:px-5 ${flexClass} ${bottomPad}`;
}

export function DialogHeaderBar({
  title,
  titleId,
  headerAction,
  hideHeaderClose,
  busy,
  closeRef,
  onClose,
}: {
  title: string;
  titleId: string;
  headerAction?: React.ReactNode;
  hideHeaderClose: boolean;
  busy: boolean;
  closeRef: React.RefObject<HTMLButtonElement | null>;
  onClose: () => void;
}) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-2.5 sm:px-5 print:hidden">
      <h2 id={titleId} className="min-w-0 truncate text-base font-bold text-ink sm:text-lg">
        {title}
      </h2>
      {(headerAction || !hideHeaderClose) && (
        <div className="flex shrink-0 items-center gap-2">
          {headerAction}
          {!hideHeaderClose && (
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              disabled={busy}
              className="touch-target shrink-0 rounded-md px-3 text-sm font-medium text-ink-muted hover:bg-surface disabled:opacity-50"
            >
              Close
            </button>
          )}
        </div>
      )}
    </header>
  );
}
