'use client';

import React, { useEffect, useState } from 'react';

export const MOBILE_ACTION_BAR_SURFACE_CLASS =
  'border-t border-slate-200 bg-white/95 pt-3 shadow-lg backdrop-blur pl-[max(0.875rem,env(safe-area-inset-left,0px))] pr-[max(0.875rem,env(safe-area-inset-right,0px))] pb-[max(0.875rem,env(safe-area-inset-bottom,0px))]';

const NON_TEXT_INPUT_TYPES = new Set([
  'button',
  'checkbox',
  'color',
  'file',
  'hidden',
  'image',
  'radio',
  'range',
  'reset',
  'submit',
]);

function isTextEntryElement(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (el as HTMLInputElement).type.toLowerCase();
    return !NON_TEXT_INPUT_TYPES.has(type);
  }
  return false;
}

function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
}

/**
 * Detects whether a mobile software keyboard or text-entry focus is active
 * so fixed bottom bars can step aside without obscuring inputs.
 */
export function useMobileKeyboardOpen(enabled = true): boolean {
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    if (!enabled || typeof window === 'undefined') {
      setKeyboardOpen(false);
      return;
    }

    let blurTimer: number | undefined;

    const evaluate = () => {
      if (!isMobileViewport()) {
        setKeyboardOpen(false);
        return;
      }
      const vv = window.visualViewport;
      const viewportShrunk = vv ? window.innerHeight - vv.height > 120 : false;
      setKeyboardOpen(viewportShrunk || isTextEntryElement(document.activeElement));
    };

    const handleFocusIn = () => {
      if (blurTimer !== undefined) {
        window.clearTimeout(blurTimer);
        blurTimer = undefined;
      }
      evaluate();
    };

    const handleFocusOut = () => {
      if (blurTimer !== undefined) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(evaluate, 0);
    };

    evaluate();
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    window.addEventListener('resize', evaluate);
    window.visualViewport?.addEventListener('resize', evaluate);

    return () => {
      if (blurTimer !== undefined) window.clearTimeout(blurTimer);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      window.removeEventListener('resize', evaluate);
      window.visualViewport?.removeEventListener('resize', evaluate);
    };
  }, [enabled]);

  return keyboardOpen;
}

export interface MobileActionBarProps {
  visible?: boolean;
  hideOnKeyboard?: boolean;
  ariaLabel?: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Centralized mobile-only fixed bottom CTA bar with consistent safe-area insets,
 * backdrop blur, z-index layering, and optional virtual-keyboard avoidance.
 */
export function MobileActionBar({
  visible = true,
  hideOnKeyboard = false,
  ariaLabel,
  className,
  children,
}: MobileActionBarProps) {
  const keyboardOpen = useMobileKeyboardOpen(visible && hideOnKeyboard);
  if (!visible || (hideOnKeyboard && keyboardOpen)) return null;

  return (
    <div
      role={ariaLabel ? 'region' : undefined}
      aria-label={ariaLabel}
      className={`md:hidden fixed inset-x-0 bottom-0 z-30 ${MOBILE_ACTION_BAR_SURFACE_CLASS} ${className ?? ''}`}
    >
      {children}
    </div>
  );
}
