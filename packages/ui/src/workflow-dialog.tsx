'use client';

import React, { useCallback, useId, useRef, useState } from 'react';
import { ErrorBoundary } from './error-boundary';
import { useModalHistoryAndScrollLock } from './use-modal-lifecycle';
import { WorkflowActivityContext, type WorkflowActivity } from './workflow-activity';
import {
  containTabFocus,
  DialogFooterActions,
  WRAPPER_SIZE_CLASS,
  type DialogFooterActionsProps,
  type WorkflowDialogSize,
} from './workflow-dialog-controls';
import { bodyClassName, dialogClassName, DialogHeaderBar } from './workflow-dialog-header';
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
