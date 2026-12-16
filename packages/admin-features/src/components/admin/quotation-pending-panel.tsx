'use client';

import React, { useState } from 'react';
import type {
  AdminQuotationDetail,
  AdminQuotationItemResolveInput,
  QuotationLineItemDto,
} from '@palnadu/contracts';
import { apiClient } from '@palnadu/api-client';
import { useNotification } from '@palnadu/ui/notification-context';

interface PendingEdit {
  action: 'quote' | 'not_available';
  offerRupees: string;
  mrpRupees: string;
}

export function QuotationPendingPanel({
  quotation,
  onUpdated,
}: {
  quotation: AdminQuotationDetail;
  onUpdated: (updated: AdminQuotationDetail) => void;
}) {
  const { notify } = useNotification();
  const pendingItems: QuotationLineItemDto[] = quotation.items.filter(
    (i) => i.pricingStatus === 'price_awaited',
  );
  const [edits, setEdits] = useState<Record<string, PendingEdit>>({});
  const [saving, setSaving] = useState(false);

  if (pendingItems.length === 0 || quotation.status === 'rejected') return null;

  const readEdit = (id: string): PendingEdit =>
    edits[id] ?? { action: 'quote', offerRupees: '', mrpRupees: '' };

  const setEdit = (id: string, patch: Partial<PendingEdit>) =>
    setEdits((prev) => ({ ...prev, [id]: { ...readEdit(id), ...patch } }));

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: AdminQuotationItemResolveInput[] = [];
    for (const item of pendingItems) {
      const state = readEdit(item.id);
      if (state.action === 'not_available') {
        payload.push({ itemId: item.id, action: 'not_available' });
        continue;
      }
      if (!state.offerRupees.trim()) continue;
      const offerPaise = Math.round(Number(state.offerRupees) * 100);
      const mrpPaise = state.mrpRupees.trim()
        ? Math.round(Number(state.mrpRupees) * 100)
        : offerPaise;
      if (!Number.isFinite(offerPaise) || offerPaise <= 0) {
        notify({ type: 'error', message: `Enter a valid price for ${item.productName}.` });
        return;
      }
      payload.push({
        itemId: item.id,
        action: 'quote',
        offerPricePaise: offerPaise,
        mrpPaise: Math.max(mrpPaise, offerPaise),
        discountType: 'none',
        discountValue: 0,
      });
    }
    if (payload.length === 0) {
      notify({ type: 'error', message: 'Enter at least one price or mark an item Not Available.' });
      return;
    }

    setSaving(true);
    try {
      const updated = await apiClient.quotations.resolvePendingItems(quotation.id, {
        items: payload,
      });
      setEdits({});
      onUpdated(updated);
      notify({
        type: 'success',
        message: `Revision #${updated.revisionNumber} issued under ${updated.referenceNumber}.`,
      });
    } catch (err) {
      notify({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to confirm pending items.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleConfirm}
      className="rounded-xl border border-amber-200 bg-amber-50/60 p-5 shadow-sm space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Confirm Pending Prices ({pendingItems.length})
          </h2>
          <p className="text-xs text-slate-600">
            Confirmed items create a new immutable revision while keeping prior quoted prices
            unchanged.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="touch-target rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
        >
          {saving ? 'Issuing Revision...' : 'Confirm & Issue Revision'}
        </button>
      </div>

      <div className="space-y-3">
        {pendingItems.map((item) => {
          const state = readEdit(item.id);
          return (
            <div
              key={item.id}
              className="rounded-lg border border-slate-200 bg-white p-3.5 grid grid-cols-1 gap-3 sm:grid-cols-4 sm:items-end"
            >
              <div className="sm:col-span-2">
                <div className="text-sm font-semibold text-slate-900">{item.productName}</div>
                <div className="text-xs text-slate-500">
                  Qty: {item.quantity} {item.unit}
                  {item.variantModel ? ` · Model: ${item.variantModel}` : ''}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Action</label>
                <select
                  value={state.action}
                  disabled={saving}
                  onChange={(e) =>
                    setEdit(item.id, { action: e.target.value as 'quote' | 'not_available' })
                  }
                  className="touch-target mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                >
                  <option value="quote">Set Price</option>
                  <option value="not_available">Not Available</option>
                </select>
              </div>
              {state.action === 'quote' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700">Unit Price (₹)</label>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    disabled={saving}
                    value={state.offerRupees}
                    onChange={(e) => setEdit(item.id, { offerRupees: e.target.value })}
                    placeholder="e.g. 2400"
                    className="touch-target mt-1 w-full rounded-md border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </form>
  );
}
