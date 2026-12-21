'use client';

import React, { useEffect, useId, useRef } from 'react';
import { containTabFocus } from './workflow-dialog-controls';

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !isOpen) return;
    const previousFocus = document.activeElement;
    if (!dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialogRef}
      onKeyDown={containTabFocus}
      aria-labelledby={titleId}
      aria-describedby={descId}
      aria-busy={busy}
      onCancel={(event) => {
        event.stopPropagation();
        event.preventDefault();
        if (!busy) onCancel();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !busy) {
          onCancel();
        }
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg border border-line bg-surface-card p-0 text-ink backdrop:bg-slate-900/50"
    >
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
        <h2 id={titleId} className="text-base font-bold text-ink">
          {title}
        </h2>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="min-h-11 min-w-11 rounded-md px-3 text-sm font-medium text-ink-muted hover:bg-surface disabled:opacity-50"
        >
          Close
        </button>
      </div>
      <p id={descId} className="px-5 py-4 text-sm text-ink-muted">
        {message}
      </p>
      <div className="flex flex-col-reverse gap-2 border-t border-line bg-surface px-5 py-3 sm:flex-row sm:justify-end">
        <button
          type="button"
          autoFocus={tone === 'danger'}
          onClick={onCancel}
          disabled={busy}
          className="min-h-11 rounded-lg border border-line bg-surface-card px-4 py-2 text-sm font-medium text-ink hover:bg-surface disabled:opacity-50"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          autoFocus={tone !== 'danger'}
          onClick={onConfirm}
          disabled={busy}
          className={`min-h-11 rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 ${
            tone === 'danger' ? 'bg-red-600 hover:bg-red-700' : 'bg-accent hover:bg-accent-hover'
          }`}
        >
          {busy ? 'Working...' : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
