'use client';

import React, { useCallback, useId, useRef, useState } from 'react';
import { ErrorBoundary } from './error-boundary';
import { WorkflowActivityContext, type WorkflowActivity } from './workflow-activity';
import {
  containTabFocus,
  DIALOG_SIZE_CLASS,
  DialogFooterActions,
  WRAPPER_SIZE_CLASS,
  type DialogFooterActionsProps,
  type WorkflowDialogSize,
} from './workflow-dialog-controls';
import {
  DiscardConfirmBanner,
  useDialogLifecycle,
  WorkflowDialogPrintStyle,
} from './workflow-dialog-parts';

export { DialogFooterActions, type DialogFooterActionsProps, type WorkflowDialogSize };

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

  useDialogLifecycle(dialogRef, closeRef, busy, dirty);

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
      <WorkflowDialogPrintStyle />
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
          <DiscardConfirmBanner
            onKeepEditing={() => setConfirmingDiscard(false)}
            onDiscard={() => {
              setConfirmingDiscard(false);
              onClose();
            }}
          />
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
