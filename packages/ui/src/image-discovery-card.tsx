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
      <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
        <span className="text-xs text-slate-600">
          Search official brand catalogs and distributor feeds for matching models.
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={onDiscover}
          className="touch-target rounded-md bg-emerald-600 px-4 py-2 font-medium text-xs text-white hover:bg-emerald-700 disabled:opacity-50"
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
    <div className="rounded-lg border border-slate-200 p-3 flex flex-col justify-between space-y-2 bg-white">
      <div className="h-32 w-full bg-slate-100 rounded flex items-center justify-center overflow-hidden">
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
                  : 'bg-slate-100 text-slate-700'
            }`}
          >
            {cand.matchConfidence === 'exact_model'
              ? `Exact: ${cand.modelMatched || 'Model'}`
              : cand.matchConfidence}
          </span>
          <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-medium">
            {cand.sourceType}
          </span>
        </div>
        {cand.attributionText && (
          <p className="text-[11px] text-slate-500 truncate" title={cand.attributionText}>
            {cand.attributionText}
          </p>
        )}
      </div>

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
        {cand.status === 'approved' ? (
          <span className="text-emerald-600 font-semibold text-[11px]">✓ Approved</span>
        ) : cand.status === 'rejected' ? (
          <span className="text-slate-400 text-[11px]">Rejected</span>
        ) : (
          <>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onReject(cand.id)}
              className="touch-target text-slate-500 hover:text-red-600 px-2 py-1 font-medium"
            >
              Reject
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onApprove(cand.id)}
              className="touch-target rounded bg-emerald-600 text-white hover:bg-emerald-700 px-3 py-1 font-medium"
            >
              Approve
            </button>
          </>
        )}
      </div>
    </div>
  );
}
