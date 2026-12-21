'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { useModalHistoryAndScrollLock } from '@palnadu/ui/use-modal-lifecycle';
import { useProductSearch } from '../../hooks/use-product-search';

export function useSearchOverlayDialog({
  open,
  initialQuery,
  triggerRef,
  onClose,
}: {
  open: boolean;
  initialQuery: string;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const suppressBackRef = useRef(false);
  const modalId = useId();
  const inputId = useId();
  const [draft, setDraft] = useState(initialQuery);
  const search = useProductSearch({ active: open, query: draft, limit: 24 });

  useModalHistoryAndScrollLock({ open, modalId, onBackRequest: onClose, suppressBackRef });

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !open) return;
    setDraft(initialQuery);
    if (document.activeElement instanceof HTMLElement) {
      previousFocusRef.current = document.activeElement;
    }
    if (dialog.isConnected && !dialog.open) dialog.showModal();
    inputRef.current?.focus({ preventScroll: true });
    return () => {
      if (dialog.open) dialog.close();
      const target =
        previousFocusRef.current && previousFocusRef.current !== document.body
          ? previousFocusRef.current
          : (triggerRef?.current ?? null);
      previousFocusRef.current = null;
      if (!suppressBackRef.current && target?.isConnected) {
        requestAnimationFrame(() => {
          if (target.isConnected) target.focus({ preventScroll: true });
        });
      }
    };
  }, [open, initialQuery, triggerRef]);

  return { dialogRef, inputRef, suppressBackRef, inputId, draft, setDraft, ...search };
}
