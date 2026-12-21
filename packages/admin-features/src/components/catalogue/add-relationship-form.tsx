'use client';

import React, { useState } from 'react';
import type { AdminProductListItem, ProductRelationshipType } from '@palnadu/contracts';
import { fieldInputClass, FormField } from '@palnadu/ui/form-field';
import { RelationshipTargetPicker } from './relationship-target-picker';

export function AddRelationshipForm({
  productId,
  linkedIds,
  targetProductId,
  selectedProduct,
  relationshipType,
  notes,
  isSubmitting,
  onSelectProduct,
  onRelationshipTypeChange,
  onNotesChange,
  onDirty,
  onSubmit,
  onCancel,
}: {
  productId: string;
  linkedIds: ReadonlySet<string>;
  targetProductId: string;
  selectedProduct: AdminProductListItem | null;
  relationshipType: ProductRelationshipType;
  notes: string;
  isSubmitting: boolean;
  onSelectProduct: (item: AdminProductListItem | null) => void;
  onRelationshipTypeChange: (val: ProductRelationshipType) => void;
  onNotesChange: (val: string) => void;
  onDirty: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}) {
  const [resetKey, setResetKey] = useState(0);

  return (
    <form
      onChangeCapture={onDirty}
      onSubmit={onSubmit}
      className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <RelationshipTargetPicker
          productId={productId}
          linkedIds={linkedIds}
          selectedProduct={selectedProduct}
          isSubmitting={isSubmitting}
          resetKey={resetKey}
          onSelectProduct={onSelectProduct}
        />
        <FormField id="rel-type" label="Relationship Type">
          {(controlProps) => (
            <select
              {...controlProps}
              disabled={isSubmitting}
              value={relationshipType}
              onChange={(e) => onRelationshipTypeChange(e.target.value as ProductRelationshipType)}
              className={fieldInputClass(false, 'emerald', 'bg-white')}
            >
              <option value="related">Related Product</option>
              <option value="complementary">Complementary (Recommended Add-on)</option>
              <option value="compatible">Compatible Hardware</option>
              <option value="required_dependency">Required Dependency</option>
              <option value="optional_accessory">Optional Accessory</option>
              <option value="recommended_upgrade">Recommended Upgrade</option>
              <option value="installation_requirement">Installation Requirement</option>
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
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="e.g. Wall mount bracket for this dome camera model"
            className={fieldInputClass(false, 'emerald', 'bg-white')}
          />
        )}
      </FormField>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={() => {
            setResetKey((k) => k + 1);
            onCancel();
          }}
          className="min-h-11 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting || !targetProductId}
          className="min-h-11 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
        >
          {isSubmitting ? 'Saving...' : 'Save Relationship'}
        </button>
      </div>
    </form>
  );
}
