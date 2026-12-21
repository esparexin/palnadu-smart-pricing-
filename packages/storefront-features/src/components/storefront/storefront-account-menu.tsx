'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';

interface StorefrontAccountMenuProps {
  isProfile?: boolean;
  href: (subPath: string) => string;
  onOpenShopMenu: () => void;
}

/**
 * Compact desktop/tablet account disclosure trigger replacing oversized Profile pills
 * and exposing saved profile, quotations, and shop details in one clean popover.
 */
export function StorefrontAccountMenu({
  isProfile,
  href,
  onOpenShopMenu,
}: StorefrontAccountMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
      className="relative hidden md:block"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((prev) => !prev)}
        className={`sq-press inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus lg:min-h-[40px] ${
          isProfile || open
            ? 'bg-accent-soft font-semibold text-accent'
            : 'text-ink-muted hover:bg-surface hover:text-ink'
        }`}
      >
        <svg
          className="h-4 w-4 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.85}
            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
          />
        </svg>
        <span>Account</span>
        <svg
          className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div
          id={panelId}
          className="absolute right-0 top-[calc(100%+6px)] z-50 w-52 rounded-xl border border-line bg-surface-card p-1.5 shadow-lg"
        >
          <Link
            href={href('/profile')}
            onClick={() => setOpen(false)}
            className="flex min-h-[40px] items-center justify-between rounded-lg px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
          >
            <span>Saved Profile</span>
          </Link>
          <Link
            href={href('/quotations')}
            onClick={() => setOpen(false)}
            className="flex min-h-[40px] items-center justify-between rounded-lg px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
          >
            <span>My Quotations</span>
          </Link>
          <div className="my-1 border-t border-line" />
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onOpenShopMenu();
            }}
            className="flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-1.5 text-left text-sm font-medium text-ink-muted hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus"
          >
            <span>Shop Info &amp; Share</span>
          </button>
        </div>
      )}
    </div>
  );
}
