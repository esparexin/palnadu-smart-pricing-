'use client';

import React, { useEffect, useRef, useState } from 'react';
import type {
  AdminProductListItem,
  ProductRelationshipType,
  RelationshipResponse,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { useNotification } from '@palnadu/ui/notification-context';
import { useWorkflowActivity } from '@palnadu/ui/workflow-activity';

export interface ProductRelationshipsSectionProps {
  productId: string;
  relationships: RelationshipResponse[];
  onRefresh: () => void;
}

export function ProductRelationshipsSection({
  productId,
  relationships,
  onRefresh,
}: ProductRelationshipsSectionProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [targetProductId, setTargetProductId] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<AdminProductListItem | null>(null);
  const [productQuery, setProductQuery] = useState('');
  const [candidateProducts, setCandidateProducts] = useState<AdminProductListItem[]>([]);
  const [searchingProducts, setSearchingProducts] = useState(false);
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

  useEffect(() => {
    if (!isAdding) return;
    let active = true;
    setSearchingProducts(true);
    const timer = setTimeout(() => {
      void apiClient.catalogue
        .listProducts({ q: productQuery.trim() || undefined, limit: 15, offset: 0 })
        .then((res) => {
          if (active) setCandidateProducts(res.items);
        })
        .catch(() => {
          if (active) setCandidateProducts([]);
        })
        .finally(() => {
          if (active) setSearchingProducts(false);
        });
    }, 150);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isAdding, productQuery]);

  const linkedIds = new Set(relationships.map((r) => r.targetProductId));
  const selectableProducts = candidateProducts.filter(
    (p) => p.id !== productId && !linkedIds.has(p.id),
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitLock.current) return;
    setError(null);
    if (!targetProductId.trim()) {
      setError('Select a product to link.');
      return;
    }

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
      setProductQuery('');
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

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-semibold text-base text-slate-900">Curated Product Relationships</h3>
          <p className="text-xs text-slate-500">
            Link complementary or related items (e.g. CCTV camera with junction box or mount).
          </p>
        </div>
        {!isAdding && (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="touch-target rounded-lg border border-emerald-600 bg-white px-3 py-1.5 font-semibold text-xs text-emerald-700 hover:bg-emerald-50"
          >
            + Add Link
          </button>
        )}
      </div>

      {error && <InlineAlert tone="error" message={error} onDismiss={() => setError(null)} />}

      {isAdding && (
        <form
          onChangeCapture={activity.markDirty}
          onSubmit={handleCreate}
          className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField id="rel-target-search" label="Target Product" required>
              {(controlProps) => (
                <div className="space-y-2">
                  {selectedProduct ? (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs">
                      <span className="truncate font-semibold text-emerald-950">
                        {selectedProduct.name}
                        {selectedProduct.model ? ` (${selectedProduct.model})` : ''}
                      </span>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => {
                          setSelectedProduct(null);
                          setTargetProductId('');
                        }}
                        className="shrink-0 font-semibold text-emerald-700 hover:text-emerald-900"
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <>
                      <input
                        {...controlProps}
                        disabled={isSubmitting}
                        type="search"
                        value={productQuery}
                        onChange={(e) => setProductQuery(e.target.value)}
                        placeholder="Search products by name or model..."
                        className={fieldInputClass(false, 'emerald', 'bg-white')}
                      />
                      <div className="max-h-36 overflow-y-auto rounded-md border border-slate-200 bg-white divide-y divide-slate-100">
                        {searchingProducts ? (
                          <p className="px-3 py-2 text-xs text-slate-500">Searching products...</p>
                        ) : selectableProducts.length === 0 ? (
                          <p className="px-3 py-2 text-xs text-slate-500">
                            No matching unlinked products found.
                          </p>
                        ) : (
                          selectableProducts.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => {
                                setSelectedProduct(item);
                                setTargetProductId(item.id);
                                setError(null);
                              }}
                              className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-emerald-50"
                            >
                              <span className="truncate font-medium text-slate-900">
                                {item.name}
                              </span>
                              {item.model && (
                                <span className="shrink-0 font-mono text-[11px] text-slate-500">
                                  {item.model}
                                </span>
                              )}
                            </button>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </FormField>
            <FormField id="rel-type" label="Relationship Type">
              {(controlProps) => (
                <select
                  {...controlProps}
                  disabled={isSubmitting}
                  value={relationshipType}
                  onChange={(e) => setRelationshipType(e.target.value as ProductRelationshipType)}
                  className={fieldInputClass(false, 'emerald', 'bg-white')}
                >
                  <option value="related">Related Product</option>
                  <option value="complementary">Complementary (Recommended Addon)</option>
                  <option value="compatible">Compatible Hardware</option>
                </select>
              )}
            </FormField>
          </div>

          <FormField id="rel-notes" label="Curation Notes (Optional)">
            {(controlProps) => (
              <input
                {...controlProps}
                disabled={isSubmitting}
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Wall mount bracket for this dome camera model"
                className={fieldInputClass(false, 'emerald', 'bg-white')}
              />
            )}
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setSelectedProduct(null);
                setTargetProductId('');
                setProductQuery('');
              }}
              className="min-h-11 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !targetProductId}
              className="min-h-11 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Relationship'}
            </button>
          </div>
        </form>
      )}

      {relationships.length === 0 && !isAdding ? (
        <p className="text-xs text-slate-400 italic">No curated relationships established.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {relationships.map((rel) => (
            <div key={rel.id} className="flex items-center justify-between py-2.5 text-xs gap-3">
              <div className="min-w-0 flex-1 break-words">
                <span className="font-semibold text-slate-800">
                  {productLookup[rel.targetProductId] ?? `${rel.targetProductId.slice(0, 8)}...`}
                </span>
                <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-medium text-[10px] text-slate-700 capitalize">
                  {rel.relationshipType}
                </span>
                {rel.notes && <span className="ml-2 text-slate-500 italic">“{rel.notes}”</span>}
              </div>
              <button
                type="button"
                onClick={() => setPendingDeleteId(rel.id)}
                className="touch-target text-red-600 hover:text-red-800 font-medium px-2 py-1 shrink-0"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog
        isOpen={Boolean(pendingDeleteId)}
        title="Remove Relationship"
        message="Are you sure you want to remove this relationship?"
        confirmLabel="Remove"
        busy={isSubmitting}
        onConfirm={handleDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
