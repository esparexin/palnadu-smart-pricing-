'use client';

import React, { useCallback, useId, useRef, useState } from 'react';
import { ErrorBoundary } from './error-boundary';
import { useModalHistoryAndScrollLock } from './use-modal-lifecycle';
import { WorkflowActivityContext, type WorkflowActivity } from './workflow-activity';
import {
  containTabFocus,
  DIALOG_SIZE_CLASS,
  DialogFooterActions,
  MOBILE_SHEET_DIALOG_CLASS,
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
  headerAction?: React.ReactNode;
  hideHeaderClose?: boolean;
  footer?: React.ReactNode;
  onClose: () => void;
  fullScreen?: boolean;
  size?: WorkflowDialogSize;
  mobileSheet?: boolean;
  dirty?: boolean;
  busy?: boolean;
}

function DialogHeaderBar({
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

function dialogClassName(mobileSheet: boolean, size: WorkflowDialogSize): string {
  const align = mobileSheet && size !== 'full' ? MOBILE_SHEET_DIALOG_CLASS : 'm-auto';
  return `${align} overflow-hidden overscroll-contain backdrop:overscroll-contain bg-surface-card p-0 text-ink backdrop:bg-slate-900/50 ${DIALOG_SIZE_CLASS[size]}`;
}

function bodyClassName(size: WorkflowDialogSize, hasFooter: boolean): string {
  const flexClass = size === 'full' ? 'flex-1' : '';
  const bottomPad = hasFooter ? '' : 'pb-[max(1rem,env(safe-area-inset-bottom))]';
  return `min-h-0 overflow-y-auto overscroll-contain p-4 sm:px-5 ${flexClass} ${bottomPad}`;
}

/** Mounted only while open. Native modal semantics keep background content inert. */
export function WorkflowDialog({
  title,
  children,
  headerAction,
  hideHeaderClose = false,
  footer,
  onClose,
  fullScreen = false,
  size,
  mobileSheet = false,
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
  const modalId = useId();

  const requestClose = (): boolean => {
    if (busy) return false;
    if (dirty && !confirmingDiscard) {
      setConfirmingDiscard(true);
      return false;
    }
    setConfirmingDiscard(false);
    onClose();
    return true;
  };

  useModalHistoryAndScrollLock({
    open: true,
    modalId,
    onBackRequest: requestClose,
  });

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
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          requestClose();
        }
      }}
      className={dialogClassName(mobileSheet, resolvedSize)}
    >
      <WorkflowDialogPrintStyle />
      <div className={WRAPPER_SIZE_CLASS[resolvedSize]}>
        <DialogHeaderBar
          title={title}
          titleId={titleId}
          headerAction={headerAction}
          hideHeaderClose={hideHeaderClose}
          busy={busy}
          closeRef={closeRef}
          onClose={() => void requestClose()}
        />
        {confirmingDiscard && (
          <DiscardConfirmBanner
            onKeepEditing={() => setConfirmingDiscard(false)}
            onDiscard={() => {
              setConfirmingDiscard(false);
              onClose();
            }}
          />
        )}
        <div className={bodyClassName(resolvedSize, Boolean(footer))}>
          <WorkflowActivityContext.Provider value={report}>
            <ErrorBoundary title="Workflow rendering error">{children}</ErrorBoundary>
          </WorkflowActivityContext.Provider>
        </div>
        {footer && (
          <footer className="shrink-0 border-t border-line bg-surface px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 print:hidden">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}
