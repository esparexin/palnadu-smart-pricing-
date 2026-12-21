'use client';

import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { useModalHistoryAndScrollLock } from '@palnadu/ui/use-modal-lifecycle';
import { useProductSearch } from '../../hooks/use-product-search';
import { StorefrontSearchResults } from './storefront-search-results';

export interface StorefrontSearchOverlayProps {
  open: boolean;
  initialQuery: string;
  triggerRef?: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  onApplySearch?: (query: string) => void;
}

/**
 * Full-screen mobile search experience strictly separated from category/brand filters.
 */
export function StorefrontSearchOverlay({
  open,
  initialQuery,
  triggerRef,
  onClose,
  onApplySearch,
}: StorefrontSearchOverlayProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const suppressBackRef = useRef(false);
  const modalId = useId();
  const inputId = useId();

  const [draft, setDraft] = useState(initialQuery);
  const { trimmed, items, total, loading, error, retry } = useProductSearch({
    active: open,
    query: draft,
    limit: 24,
  });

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

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label="Search products"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="fixed inset-0 m-0 flex h-[100dvh] max-h-none w-full max-w-none flex-col bg-surface p-0"
    >
      <div className="mx-auto flex h-full w-full flex-col overflow-hidden bg-surface">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            suppressBackRef.current = true;
            onApplySearch?.(draft);
            onClose();
          }}
          className="flex shrink-0 items-center gap-1 border-b border-line bg-surface-card px-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] sm:px-3"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="touch-target inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-ink hover:bg-surface"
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
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>

          <label htmlFor={inputId} className="sr-only">
            Search products, brands, and models
          </label>
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Search products, brands, models..."
            className="sq-search-input min-h-[44px] min-w-0 flex-1 bg-transparent px-1 text-base text-ink placeholder:text-ink-muted focus:outline-none sm:text-sm"
          />

          {draft && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setDraft('');
                inputRef.current?.focus({ preventScroll: true });
              }}
              className="touch-target inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-lg text-ink-muted hover:bg-surface hover:text-ink"
            >
              &times;
            </button>
          )}
        </form>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom,0px)]">
          <StorefrontSearchResults
            trimmed={trimmed}
            loading={loading}
            error={error}
            items={items}
            total={total}
            onRetry={retry}
            onProductLinkClick={() => {
              suppressBackRef.current = true;
              onClose();
            }}
          />
        </div>
      </div>
    </dialog>
  );
}
