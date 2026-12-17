'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { ImageCandidateResponse } from '@palnadu/contracts';
import { WorkflowDialog } from './workflow-dialog';

export interface ImageDiscoveryModalProps {
  productId: string;
  media: {
    listCandidates: (productId: string) => Promise<ImageCandidateResponse[]>;
    discoverImages: (productId: string) => Promise<ImageCandidateResponse[]>;
    approveCandidate: (
      productId: string,
      candidateId: string,
      options: { isPrimary: boolean },
    ) => Promise<unknown>;
    rejectCandidate: (productId: string, candidateId: string) => Promise<unknown>;
  };
  isOpen: boolean;
  onClose: () => void;
  onImageApproved: () => void;
}

function ImageDiscoveryContent({
  productId,
  media,
  isOpen,
  onClose,
  onImageApproved,
}: ImageDiscoveryModalProps) {
  const [candidates, setCandidates] = useState<ImageCandidateResponse[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const actionLock = useRef(false);
  const [isActing, setIsActing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      loadCandidates();
    }
  }, [isOpen, productId]);

  const loadCandidates = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await media.listCandidates(productId);
      setCandidates(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load candidates');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDiscover = async () => {
    if (actionLock.current || isLoading) return;
    actionLock.current = true;
    setIsDiscovering(true);
    setError(null);
    try {
      const data = await media.discoverImages(productId);
      setCandidates(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Discovery search failed');
    } finally {
      actionLock.current = false;
      setIsDiscovering(false);
    }
  };

  const handleApprove = async (candidateId: string) => {
    if (actionLock.current || isLoading) return;
    actionLock.current = true;
    setIsActing(true);
    setError(null);
    try {
      await media.approveCandidate(productId, candidateId, { isPrimary: false });
      setCandidates((prev) =>
        prev.map((c) => (c.id === candidateId ? { ...c, status: 'approved' } : c)),
      );
      onImageApproved();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to approve candidate');
    } finally {
      actionLock.current = false;
      setIsActing(false);
    }
  };

  const handleReject = async (candidateId: string) => {
    if (actionLock.current || isLoading) return;
    actionLock.current = true;
    setIsActing(true);
    setError(null);
    try {
      await media.rejectCandidate(productId, candidateId);
      setCandidates((prev) =>
        prev.map((c) => (c.id === candidateId ? { ...c, status: 'rejected' } : c)),
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to reject candidate');
    } finally {
      actionLock.current = false;
      setIsActing(false);
    }
  };

  if (!isOpen) return null;

  return (
    <WorkflowDialog
      fullScreen
      title="Hybrid Product Image Discovery"
      onClose={onClose}
      busy={isLoading || isDiscovering || isActing}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
          <span className="text-xs text-slate-600">
            Search official brand catalogs and distributor feeds for matching models.
          </span>
          <button
            type="button"
            disabled={isLoading || isDiscovering || isActing}
            onClick={handleDiscover}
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

        {isLoading ? (
          <p className="text-xs text-slate-500 py-6 text-center">Loading candidate images...</p>
        ) : candidates.length === 0 ? (
          <div className="text-center py-8 text-slate-500 text-xs">
            No discovered image candidates available. Upload product images manually or connect a
            discovery provider feed.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {candidates.map((cand) => (
              <div
                key={cand.id}
                className="rounded-lg border border-slate-200 p-3 flex flex-col justify-between space-y-2 bg-white"
              >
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
                        disabled={isLoading || isDiscovering || isActing}
                        onClick={() => handleReject(cand.id)}
                        className="touch-target text-slate-500 hover:text-red-600 px-2 py-1 font-medium"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        disabled={isLoading || isDiscovering || isActing}
                        onClick={() => handleApprove(cand.id)}
                        className="touch-target rounded bg-emerald-600 text-white hover:bg-emerald-700 px-3 py-1 font-medium"
                      >
                        Approve
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </WorkflowDialog>
  );
}
export function ImageDiscoveryModal(props: ImageDiscoveryModalProps) {
  return props.isOpen ? <ImageDiscoveryContent key={props.productId} {...props} /> : null;
}
