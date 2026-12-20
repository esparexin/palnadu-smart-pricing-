'use client';

import React, { useEffect } from 'react';

export function useDialogLifecycle(
  dialogRef: React.RefObject<HTMLDialogElement | null>,
  closeRef: React.RefObject<HTMLButtonElement | null>,
  busy: boolean,
  dirty: boolean,
) {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus({ preventScroll: true });
      }
    };
  }, [dialogRef]);

  // A completed action can remove its own button, leaving focus on the document.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!busy && dialog?.open && document.activeElement === document.body) {
      closeRef.current?.focus({ preventScroll: true });
    }
  }, [busy, closeRef, dialogRef]);

  useEffect(() => {
    if (!dirty) return;
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [dirty]);
}

export function WorkflowDialogPrintStyle() {
  return (
    <style media="print">{`
      body:has(dialog[open] .quotation-print-page) * { visibility: hidden; }
      dialog[open] .quotation-print-page,
      dialog[open] .quotation-print-page * { visibility: visible !important; }
      dialog[open]:has(.quotation-print-page) {
        position: absolute !important; inset: 0 !important; margin: 0 !important;
        border: 0 !important; width: 100% !important;
      }
      dialog[open]:has(.quotation-print-page),
      dialog[open]:has(.quotation-print-page) div {
        height: auto !important; max-height: none !important; overflow: visible !important;
      }
      dialog[open] .quotation-print-page { position: absolute; top: 0; left: 0; width: 100%; }
      dialog[open]::backdrop { background: transparent; }
    `}</style>
  );
}

export function DiscardConfirmBanner({
  onKeepEditing,
  onDiscard,
}: {
  onKeepEditing: () => void;
  onDiscard: () => void;
}) {
  return (
    <div
      role="alertdialog"
      aria-label="Confirm discarding unsaved changes"
      className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
    >
      <span className="font-medium">Discard unsaved changes?</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onKeepEditing}
          className="min-h-11 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
        >
          Keep editing
        </button>
        <button
          type="button"
          onClick={onDiscard}
          className="min-h-11 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
        >
          Discard
        </button>
      </div>
    </div>
  );
}
