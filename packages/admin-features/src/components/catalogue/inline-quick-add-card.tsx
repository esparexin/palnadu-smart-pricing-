'use client';

import React, { useState } from 'react';
import { slugify, validateSlug } from '@palnadu/contracts';
import { InlineAlert } from '@palnadu/ui/inline-alert';

export interface InlineQuickAddCardProps {
  disabled: boolean;
  canSubmit: boolean;
  submitLabel?: string;
  submittingLabel?: string;
  slugValue?: string;
  invalidSlugMessage?: string;
  layout?: 'stacked' | 'row';
  onSubmit: (slug: string) => Promise<void>;
  onCancel: () => void;
  fallbackError: string;
  children: (busy: boolean) => React.ReactNode;
}

/** Shared inline quick-add wrapper handling slug checks, submission busy state, and alerts. */
export function InlineQuickAddCard({
  disabled,
  canSubmit,
  submitLabel = 'Add',
  submittingLabel = '...',
  slugValue,
  invalidSlugMessage = 'Name must include letters or numbers.',
  layout = 'stacked',
  onSubmit,
  onCancel,
  fallbackError,
  children,
}: InlineQuickAddCardProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (!canSubmit || busy) return;
    const slug = slugify((slugValue ?? '').trim());
    if (slugValue !== undefined && validateSlug(slug)) {
      setError(invalidSlugMessage);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit(slug);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : fallbackError);
    } finally {
      setBusy(false);
    }
  };

  const actions = (
    <div className="flex justify-end gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={onCancel}
        className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
      >
        Cancel
      </button>
      <button
        type="button"
        disabled={disabled || busy || !canSubmit}
        onClick={() => void handleSave()}
        className="min-h-11 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {busy ? submittingLabel : submitLabel}
      </button>
    </div>
  );

  return (
    <div className="mt-2 space-y-2 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5">
      {layout === 'row' ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          {children(busy)}
          {actions}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{children(busy)}</div>
          {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}
          {actions}
        </>
      )}
      {layout === 'row' && error && (
        <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />
      )}
    </div>
  );
}
