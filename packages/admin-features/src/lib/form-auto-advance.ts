import type React from 'react';

const FOCUSABLE_SELECTOR =
  'input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([disabled]), select:not([disabled]), textarea:not([disabled])';

const NAV_KEYS = new Set(['ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown']);

function isControlEmpty(el: HTMLElement): boolean {
  if (
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement
  ) {
    return el.value.trim() === '';
  }
  return false;
}

/**
 * Moves focus to the next visible enabled form field (preferring the next empty field)
 * after a selection completes, waiting one frame so conditional fields render first.
 */
export function focusNextFormField(
  fromEl: HTMLElement | null,
  container?: HTMLElement | null,
): void {
  if (!fromEl || typeof window === 'undefined' || typeof document === 'undefined') return;
  const root = container ?? fromEl.closest('form') ?? document.body;
  window.requestAnimationFrame(() => {
    const controls = [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
      (el) => el.getClientRects().length > 0,
    );
    const idx = controls.indexOf(fromEl);
    if (idx === -1) return;
    const after = controls.slice(idx + 1);
    const target = after.find(isControlEmpty) ?? after[0];
    target?.focus();
  });
}

/** Focuses a field by element id after the next paint frame. */
export function focusFieldById(id: string): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  window.requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (el instanceof HTMLElement) el.focus();
  });
}

/**
 * Returns select event handlers that auto-advance on committed pointer/Enter selection
 * without stealing focus while browsing options with Arrow keys.
 */
export function createSelectAutoAdvanceProps(
  onValue: (value: string) => void,
  arrowNavRef: React.MutableRefObject<boolean>,
) {
  return {
    onPointerDown: () => {
      arrowNavRef.current = false;
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLSelectElement>) => {
      if (NAV_KEYS.has(e.key)) arrowNavRef.current = true;
      else if (e.key === 'Enter') arrowNavRef.current = false;
    },
    onChange: (e: React.ChangeEvent<HTMLSelectElement>) => {
      const next = e.target.value;
      onValue(next);
      if (next && !arrowNavRef.current) {
        focusNextFormField(e.currentTarget);
      }
    },
  };
}
