'use client';

import React from 'react';

export type WorkflowDialogSize = 'sm' | 'md' | 'lg' | 'xl' | 'full';

export const DIALOG_SIZE_CLASS: Readonly<Record<WorkflowDialogSize, string>> = {
  sm: 'w-[calc(100%-1.5rem)] max-w-md h-fit max-h-[88dvh] rounded-xl border border-slate-200 shadow-xl sm:max-h-[90dvh]',
  md: 'w-[calc(100%-1.5rem)] max-w-xl h-fit max-h-[88dvh] rounded-xl border border-slate-200 shadow-xl sm:max-h-[90dvh]',
  lg: 'w-[calc(100%-1.5rem)] max-w-3xl h-fit max-h-[90dvh] rounded-xl border border-slate-200 shadow-xl sm:max-h-[92dvh]',
  xl: 'w-[calc(100%-1.5rem)] max-w-6xl h-fit max-h-[90dvh] rounded-xl border border-slate-200 shadow-xl sm:max-h-[92dvh]',
  full: 'h-[100dvh] max-h-[100dvh] w-full max-w-none',
};

export const WRAPPER_SIZE_CLASS: Readonly<Record<WorkflowDialogSize, string>> = {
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

export function containTabFocus(event: React.KeyboardEvent<HTMLDialogElement>): void {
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
