'use client';

import React from 'react';
import type { RelationshipResponse } from '@palnadu/contracts';
import { ConfirmDialog } from '@palnadu/ui/confirm-dialog';
import { InlineAlert } from '@palnadu/ui/inline-alert';
import { AddRelationshipForm } from './add-relationship-form';
import { useProductRelationshipsState } from './use-product-relationships';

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
  const s = useProductRelationshipsState(productId, relationships, onRefresh);
  const linkedIds = new Set(relationships.map((r) => r.targetProductId));

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h2 className="font-semibold text-base text-slate-900">Curated Product Relationships</h2>
          <p className="text-xs text-slate-500">
            Link complementary or related items (e.g. CCTV camera with junction box or mount).
          </p>
        </div>
        {!s.isAdding && (
          <button
            type="button"
            onClick={() => s.setIsAdding(true)}
            className="touch-target rounded-lg border border-emerald-600 bg-white px-3 py-1.5 font-semibold text-xs text-emerald-700 hover:bg-emerald-50"
          >
            + Add Link
          </button>
        )}
      </div>

      {s.error && <InlineAlert tone="error" message={s.error} onDismiss={() => s.setError(null)} />}

      {s.isAdding && (
        <AddRelationshipForm
          productId={productId}
          linkedIds={linkedIds}
          targetProductId={s.targetProductId}
          selectedProduct={s.selectedProduct}
          relationshipType={s.relationshipType}
          notes={s.notes}
          isSubmitting={s.isSubmitting}
          onSelectProduct={(item) => {
            s.setSelectedProduct(item);
            s.setTargetProductId(item?.id ?? '');
            if (item) s.setError(null);
          }}
          onRelationshipTypeChange={s.setRelationshipType}
          onNotesChange={s.setNotes}
          onDirty={s.markDirty}
          onSubmit={s.handleCreate}
          onCancel={() => {
            s.setIsAdding(false);
            s.setSelectedProduct(null);
            s.setTargetProductId('');
          }}
        />
      )}

      {relationships.length === 0 && !s.isAdding ? (
        <p className="text-xs text-ink-muted italic">No curated relationships established.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {relationships.map((rel) => (
            <div key={rel.id} className="flex items-center justify-between py-2.5 text-xs gap-3">
              <div className="min-w-0 flex-1 break-words">
                <span className="font-semibold text-slate-800">
                  {s.productLookup[rel.targetProductId] ?? `${rel.targetProductId.slice(0, 8)}...`}
                </span>
                <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-medium text-[10px] text-slate-700 capitalize">
                  {rel.relationshipType}
                </span>
                {rel.notes && <span className="ml-2 text-slate-500 italic">“{rel.notes}”</span>}
              </div>
              <button
                type="button"
                onClick={() => s.setPendingDeleteId(rel.id)}
                className="touch-target text-red-600 hover:text-red-800 font-medium px-2 py-1 shrink-0"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}
      <ConfirmDialog
        isOpen={Boolean(s.pendingDeleteId)}
        title="Remove Relationship"
        message="Are you sure you want to remove this relationship?"
        confirmLabel="Remove"
        busy={s.isSubmitting}
        onConfirm={s.handleDelete}
        onCancel={() => s.setPendingDeleteId(null)}
      />
    </div>
  );
}
