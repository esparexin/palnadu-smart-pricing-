'use client';

import { useEffect, useRef, useState } from 'react';
import type {
  AdminProductListItem,
  ProductRelationshipType,
  RelationshipResponse,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';

export function useProductRelationshipsState(
  productId: string,
  relationships: RelationshipResponse[],
  onRefresh: () => void,
) {
  const [isAdding, setIsAdding] = useState(false);
  const [targetProductId, setTargetProductId] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<AdminProductListItem | null>(null);
  const [productLookup, setProductLookup] = useState<Record<string, string>>({});
  const [relationshipType, setRelationshipType] = useState<ProductRelationshipType>('related');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const activity = useWorkflowActivity(isSubmitting);
  const submitLock = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const { notify } = useNotification();

  useEffect(() => {
    if (relationships.length === 0) return;
    let active = true;
    const missingIds = relationships
      .map((r) => r.targetProductId)
      .filter((id) => !productLookup[id]);
    if (missingIds.length === 0) return;

    void Promise.all(
      missingIds.map(async (id) => {
        try {
          const detail = await apiClient.catalogue.getProduct(id);
          return [id, detail.model ? `${detail.name} (${detail.model})` : detail.name] as const;
        } catch {
          return null;
        }
      }),
    ).then((entries) => {
      if (!active) return;
      const updates: Record<string, string> = {};
      for (const entry of entries) {
        if (entry) updates[entry[0]] = entry[1];
      }
      if (Object.keys(updates).length > 0) {
        setProductLookup((prev) => ({ ...prev, ...updates }));
      }
    });
    return () => {
      active = false;
    };
  }, [relationships, productLookup]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);
    if (!targetProductId.trim()) return setError('Select a product to link.');

    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await apiClient.catalogue.createRelationship(productId, {
        targetProductId: targetProductId.trim(),
        relationshipType,
        confirmedByAdmin: true,
        notes: notes.trim() || undefined,
      });
      if (selectedProduct) {
        const label = selectedProduct.model
          ? `${selectedProduct.name} (${selectedProduct.model})`
          : selectedProduct.name;
        setProductLookup((prev) => ({ ...prev, [selectedProduct.id]: label }));
      }
      setTargetProductId('');
      setSelectedProduct(null);
      setNotes('');
      setIsAdding(false);
      activity.markSaved();
      onRefresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create relationship');
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!pendingDeleteId || submitLock.current) return;
    submitLock.current = true;
    setIsSubmitting(true);
    try {
      await apiClient.catalogue.deleteRelationship(productId, pendingDeleteId);
      setPendingDeleteId(null);
      onRefresh();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to delete relationship';
      setError(message);
      notify({ type: 'error', message });
      setPendingDeleteId(null);
    } finally {
      submitLock.current = false;
      setIsSubmitting(false);
    }
  };

  return {
    isAdding,
    setIsAdding,
    targetProductId,
    setTargetProductId,
    selectedProduct,
    setSelectedProduct,
    productLookup,
    relationshipType,
    setRelationshipType,
    notes,
    setNotes,
    isSubmitting,
    markDirty: activity.markDirty,
    error,
    setError,
    pendingDeleteId,
    setPendingDeleteId,
    handleCreate,
    handleDelete,
  };
}
