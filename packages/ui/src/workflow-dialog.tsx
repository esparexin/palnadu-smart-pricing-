'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';

import { ErrorBoundary } from './error-boundary';
import { WorkflowActivityContext, type WorkflowActivity } from './workflow-activity';

export type WorkflowDialogSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export interface WorkflowDialogProps {
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  onClose: () => void;
  fullScreen?: boolean;
  size?: WorkflowDialogSize;
  dirty?: boolean;
  busy?: boolean;
}

const DIALOG_SIZE_CLASS: Readonly<Record<WorkflowDialogSize, string>> = {
  sm: 'w-[calc(100%-1.5rem)] max-w-md h-auto max-h-[88dvh] rounded-xl border border-slate-200 shadow-xl sm:max-h-[90dvh]',
  md: 'w-[calc(100%-1.5rem)] max-w-xl h-auto max-h-[88dvh] rounded-xl border border-slate-200 shadow-xl sm:max-h-[90dvh]',
  lg: 'w-[calc(100%-1.5rem)] max-w-3xl h-auto max-h-[90dvh] rounded-xl border border-slate-200 shadow-xl sm:max-h-[92dvh]',
  xl: 'w-[calc(100%-1.5rem)] max-w-5xl h-auto max-h-[90dvh] rounded-xl border border-slate-200 shadow-xl sm:max-h-[92dvh]',
  full: 'h-[100dvh] max-h-[100dvh] w-full max-w-none',
};

const WRAPPER_SIZE_CLASS: Readonly<Record<WorkflowDialogSize, string>> = {
  sm: 'flex max-h-[88dvh] flex-col sm:max-h-[90dvh]',
  md: 'flex max-h-[88dvh] flex-col sm:max-h-[90dvh]',
  lg: 'flex max-h-[90dvh] flex-col sm:max-h-[92dvh]',
  xl: 'flex max-h-[90dvh] flex-col sm:max-h-[92dvh]',
  full: 'flex h-full max-h-[100dvh] flex-col',
};

export interface DialogFooterActionsProps {
  cancelLabel?: string;
  submitLabel: string;
  busyLabel?: string;
  busy?: boolean;
  disabled?: boolean;
  formId?: string;
  onCancel: () => void;
  onSubmit?: () => void;
}

/** Shared compact, mobile-safe footer action bar for modal workflows. */
export function DialogFooterActions({
  cancelLabel = 'Cancel',
  submitLabel,
  busyLabel = 'Saving...',
  busy = false,
  disabled = false,
  formId,
  onCancel,
  onSubmit,
}: DialogFooterActionsProps) {
  return (
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <button
        type="button"
        onClick={onCancel}
        disabled={busy}
        className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
      >
        {cancelLabel}
      </button>
      <button
        type={onSubmit ? 'button' : 'submit'}
        form={onSubmit ? undefined : formId}
        onClick={onSubmit}
        disabled={busy || disabled}
        className="min-h-11 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? busyLabel : submitLabel}
      </button>
    </div>
  );
}

function containTabFocus(event: React.KeyboardEvent<HTMLDialogElement>): void {
  if (
    event.key !== 'Tab' ||
    (event.target as HTMLElement).closest('dialog') !== event.currentTarget
  )
    return;
  const elements = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
    ),
  ].filter((element) => element.getClientRects().length > 0);
  const first = elements[0];
  const last = elements.at(-1);
  if (!first || !last) {
    event.preventDefault();
    return;
  }
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

/** Mounted only while open. Native modal semantics keep background content inert. */
export function WorkflowDialog({
  title,
  children,
  footer,
  onClose,
  fullScreen = false,
  size,
  dirty: suppliedDirty = false,
  busy: suppliedBusy = false,
}: WorkflowDialogProps) {
  const resolvedSize = fullScreen ? 'full' : (size ?? 'md');
  const [activities, setActivities] = useState<Record<string, WorkflowActivity>>({});
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);
  const report = useCallback((id: string, state: WorkflowActivity | null) => {
    setActivities((previous) => {
      const next = { ...previous };
      if (state) next[id] = state;
      else delete next[id];
      return next;
    });
  }, []);
  const dirty = suppliedDirty || Object.values(activities).some((state) => state.dirty);
  const busy = suppliedBusy || Object.values(activities).some((state) => state.busy);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const requestClose = () => {
    if (busy) return;
    if (dirty && !confirmingDiscard) {
      setConfirmingDiscard(true);
      return;
    }
    setConfirmingDiscard(false);
    onClose();
  };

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
  }, []);

  // A completed action can remove its own button, leaving focus on the document.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!busy && dialog?.open && document.activeElement === document.body) {
      closeRef.current?.focus({ preventScroll: true });
    }
  }, [busy]);

  useEffect(() => {
    if (!dirty) return;
    const protect = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [dirty]);

  return (
    <dialog
      ref={dialogRef}
      onKeyDown={containTabFocus}
      aria-labelledby={titleId}
      aria-busy={busy}
      onCancel={(event) => {
        event.stopPropagation();
        event.preventDefault();
        requestClose();
      }}
      className={`m-auto overflow-hidden overscroll-contain backdrop:overscroll-contain bg-white p-0 text-slate-900 backdrop:bg-slate-900/50 ${DIALOG_SIZE_CLASS[resolvedSize]}`}
    >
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
      <div className={WRAPPER_SIZE_CLASS[resolvedSize]}>
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-slate-200 px-4 py-3 sm:px-5">
          <h2 id={titleId} className="truncate text-base font-bold text-slate-900 sm:text-lg">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={requestClose}
            disabled={busy}
            className="min-h-11 min-w-11 shrink-0 rounded-md px-3 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
          >
            Close
          </button>
        </header>
        {confirmingDiscard && (
          <div
            role="alertdialog"
            aria-label="Confirm discarding unsaved changes"
            className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            <span className="font-medium">Discard unsaved changes?</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmingDiscard(false)}
                className="min-h-11 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
              >
                Keep editing
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmingDiscard(false);
                  onClose();
                }}
                className="min-h-11 rounded-md bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Discard
              </button>
            </div>
          </div>
        )}
        <div
          className={`min-h-0 overflow-y-auto overscroll-contain p-4 sm:px-5 ${
            resolvedSize === 'full' ? 'flex-1' : ''
          } ${footer ? '' : 'pb-[max(1rem,env(safe-area-inset-bottom))]'}`}
        >
          <WorkflowActivityContext.Provider value={report}>
            <ErrorBoundary title="Workflow rendering error">{children}</ErrorBoundary>
          </WorkflowActivityContext.Provider>
        </div>
        {footer && (
          <footer className="shrink-0 border-t border-slate-200 bg-slate-50/70 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}
