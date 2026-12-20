'use client';

import React from 'react';
import type { ImageCandidateResponse } from '@palnadu/contracts';

export function ImageDiscoveryToolbar({
  busy,
  isDiscovering,
  error,
  onDiscover,
}: {
  busy: boolean;
  isDiscovering: boolean;
  error: string | null;
  onDiscover: () => void;
}) {
  return (
    <>
      <div className="flex items-center justify-between rounded-lg border border-line bg-surface p-3">
        <span className="text-xs text-ink-muted">
          Search official brand catalogs and distributor feeds for matching models.
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={onDiscover}
          className="touch-target rounded-md bg-accent px-4 py-2 font-medium text-xs text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {isDiscovering ? 'Searching...' : 'Run Image Discovery'}
        </button>
      </div>

      {error && (
        <div className="rounded-md bg-red-50 p-3 text-red-800 text-xs" role="alert">
          {error}
        </div>
      )}
    </>
  );
}

export function ImageDiscoveryCard({
  candidate: cand,
  disabled,
  onReject,
  onApprove,
}: {
  candidate: ImageCandidateResponse;
  disabled: boolean;
  onReject: (candidateId: string) => void;
  onApprove: (candidateId: string) => void;
}) {
  return (
    <div className="flex flex-col justify-between space-y-2 rounded-lg border border-line bg-surface-card p-3">
      <div className="flex h-32 w-full items-center justify-center overflow-hidden rounded bg-surface">
        <img
          src={cand.thumbnailUrl || cand.sourceUrl}
          alt={cand.modelMatched || 'Discovered asset'}
          className="h-full w-full object-contain"
        />
      </div>
      <div className="space-y-1 text-xs">
        <div className="flex flex-wrap gap-1">
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
              cand.matchConfidence === 'exact_model'
                ? 'bg-emerald-100 text-emerald-800'
                : cand.matchConfidence === 'prefix_match'
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-surface text-ink-muted'
            }`}
          >
            {cand.matchConfidence === 'exact_model'
              ? `Exact: ${cand.modelMatched || 'Model'}`
              : cand.matchConfidence}
          </span>
          <span className="rounded bg-surface px-1.5 py-0.5 font-medium text-[10px] text-ink-muted">
            {cand.sourceType}
          </span>
        </div>
        {cand.attributionText && (
          <p className="truncate text-[11px] text-ink-muted" title={cand.attributionText}>
            {cand.attributionText}
          </p>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-line pt-2 text-xs">
        {cand.status === 'approved' ? (
          <span className="text-accent font-semibold text-[11px]">✓ Approved</span>
        ) : cand.status === 'rejected' ? (
          <span className="text-ink-muted text-[11px]">Rejected</span>
        ) : (
          <>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onReject(cand.id)}
              className="touch-target px-2 py-1 font-medium text-ink-muted hover:text-red-600"
            >
              Reject
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onApprove(cand.id)}
              className="touch-target rounded bg-accent px-3 py-1 font-medium text-white hover:bg-accent-hover"
            >
              Approve
            </button>
          </>
        )}
      </div>
    </div>
  );
}
