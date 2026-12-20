'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { ImageCandidateResponse } from '@palnadu/contracts';
import { ImageDiscoveryCard, ImageDiscoveryToolbar } from './image-discovery-card';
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
      setCandidates(await media.listCandidates(productId));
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
      setCandidates(await media.discoverImages(productId));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Discovery search failed');
    } finally {
      actionLock.current = false;
      setIsDiscovering(false);
    }
  };

  const runCandidateAction = async (
    candidateId: string,
    status: 'approved' | 'rejected',
    fn: () => Promise<unknown>,
    fallback: string,
    onDone?: () => void,
  ) => {
    if (actionLock.current || isLoading) return;
    actionLock.current = true;
    setIsActing(true);
    setError(null);
    try {
      await fn();
      setCandidates((prev) => prev.map((c) => (c.id === candidateId ? { ...c, status } : c)));
      onDone?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : fallback);
    } finally {
      actionLock.current = false;
      setIsActing(false);
    }
  };

  if (!isOpen) return null;
  const busy = isLoading || isDiscovering || isActing;

  return (
    <WorkflowDialog fullScreen title="Hybrid Product Image Discovery" onClose={onClose} busy={busy}>
      <div className="space-y-4">
        <ImageDiscoveryToolbar
          busy={busy}
          isDiscovering={isDiscovering}
          error={error}
          onDiscover={handleDiscover}
        />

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
              <ImageDiscoveryCard
                key={cand.id}
                candidate={cand}
                disabled={busy}
                onReject={(id) =>
                  runCandidateAction(
                    id,
                    'rejected',
                    () => media.rejectCandidate(productId, id),
                    'Failed to reject candidate',
                  )
                }
                onApprove={(id) =>
                  runCandidateAction(
                    id,
                    'approved',
                    () => media.approveCandidate(productId, id, { isPrimary: false }),
                    'Failed to approve candidate',
                    onImageApproved,
                  )
                }
              />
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
