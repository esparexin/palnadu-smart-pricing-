'use client';

import React, { useRef } from 'react';

export interface TabOption<T extends string = string> {
  id: T;
  label: string;
}

export function TabList<T extends string>({
  ariaLabel,
  tabs,
  activeId,
  onSelect,
  className = '',
}: {
  ariaLabel: string;
  tabs: readonly TabOption<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  className?: string;
}) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx: number;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabs.length - 1;
    else return;

    e.preventDefault();
    const target = tabs[nextIdx];
    if (!target) return;
    onSelect(target.id);
    buttonRefs.current[nextIdx]?.focus();
  };

  return (
    <div role="tablist" aria-label={ariaLabel} className={className}>
      {tabs.map((t, idx) => {
        const selected = t.id === activeId;
        return (
          <button
            key={t.id}
            ref={(el) => {
              buttonRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            tabIndex={selected ? 0 : -1}
            aria-selected={selected}
            onClick={() => onSelect(t.id)}
            onKeyDown={(e) => handleKeyDown(e, idx)}
            className={`touch-target shrink-0 rounded-md px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-focus sm:text-sm ${
              selected ? 'bg-accent text-white shadow-sm' : 'text-ink-muted hover:bg-surface'
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
