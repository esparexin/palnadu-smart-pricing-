'use client';

import React, { useEffect, useState } from 'react';
import type { CategoryResponse, MasterAttributeDto } from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { WorkflowDialog } from '@palnadu/ui/workflow-dialog';
import { useNotification } from '@palnadu/ui/notification-context';
import { MasterDataFormModal } from '../master-data/master-data-form-modal';

interface MappedState {
  selected: boolean;
  isRequired: boolean;
}

export function CategoryAttributesModal({
  category,
  onClose,
}: {
  category: CategoryResponse | null;
  onClose: () => void;
}) {
  const { notify } = useNotification();
  const [attributes, setAttributes] = useState<MasterAttributeDto[]>([]);
  const [mapped, setMapped] = useState<Map<string, MappedState>>(new Map());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newAttrOpen, setNewAttrOpen] = useState(false);

  const load = async (catId: string) => {
    setLoading(true);
    try {
      const [allRes, catRes] = await Promise.all([
        apiClient.masterData.listAttributes({ limit: 100 }),
        apiClient.masterData.getCategoryAttributes(catId),
      ]);
      setAttributes(allRes.items);
      const next = new Map<string, MappedState>();
      for (const item of catRes.items) {
        next.set(item.attributeId, { selected: true, isRequired: item.isRequired });
      }
      setMapped(next);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (category) void load(category.id);
  }, [category]);

  if (!category) return null;

  const toggleAttr = (id: string) => {
    setMapped((prev) => {
      const next = new Map(prev);
      const curr = next.get(id);
      if (curr?.selected) next.delete(id);
      else next.set(id, { selected: true, isRequired: false });
      return next;
    });
  };

  const toggleRequired = (id: string) => {
    setMapped((prev) => {
      const next = new Map(prev);
      const curr = next.get(id);
      if (curr) next.set(id, { selected: true, isRequired: !curr.isRequired });
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const items = attributes
        .filter((a) => mapped.get(a.id)?.selected)
        .map((a, idx) => ({
          attributeId: a.id,
          isRequired: Boolean(mapped.get(a.id)?.isRequired),
          sortOrder: idx,
        }));
      await apiClient.masterData.setCategoryAttributes(category.id, items);
      notify({ type: 'success', message: `Saved specification fields for ${category.name}.` });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <WorkflowDialog
      fullScreen
      title={`Fields · ${category.name}`}
      onClose={onClose}
      busy={saving}
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setNewAttrOpen(true)}
            className="touch-target rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-emerald-700"
          >
            + Add Attribute
          </button>
          <button
            type="button"
            disabled={saving || loading}
            onClick={() => void handleSave()}
            className="touch-target rounded-md bg-emerald-700 px-4 py-2 font-semibold text-xs text-white disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Fields'}
          </button>
        </div>
      }
    >
      {loading ? (
        <p className="text-sm text-slate-500 py-4">Loading attributes...</p>
      ) : attributes.length === 0 ? (
        <p className="text-sm text-slate-500 py-4">
          No attributes yet. Use + Add Attribute below to define fields for {category.name}.
        </p>
      ) : (
        <div className="space-y-2 py-2">
          {attributes.map((attr) => {
            const state = mapped.get(attr.id);
            const selected = Boolean(state?.selected);
            return (
              <div
                key={attr.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
              >
                <label className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleAttr(attr.id)}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                  />
                  <span>
                    {attr.name}{' '}
                    <span className="font-mono text-xs text-slate-400">({attr.valueType})</span>
                  </span>
                </label>
                {selected && (
                  <label className="flex items-center gap-1.5 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(state?.isRequired)}
                      onChange={() => toggleRequired(attr.id)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                    />
                    Required
                  </label>
                )}
              </div>
            );
          })}
        </div>
      )}

      {newAttrOpen && (
        <MasterDataFormModal
          kind="attributes"
          brands={[]}
          units={[]}
          isOpen
          onClose={() => setNewAttrOpen(false)}
          onSaved={(created) => {
            if (created && 'valueType' in created) {
              setAttributes((prev) => [...prev, created]);
              setMapped((prev) =>
                new Map(prev).set(created.id, { selected: true, isRequired: false }),
              );
            }
          }}
        />
      )}
    </WorkflowDialog>
  );
}
