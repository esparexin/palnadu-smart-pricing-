import type { AdminQuotationItemResolveInput, QuotationLineItemDto } from '@palnadu/contracts';

export interface PendingEdit {
  action: 'quote' | 'not_available';
  offerRupees: string;
  mrpRupees: string;
}

export const EMPTY_PENDING_EDIT: PendingEdit = {
  action: 'quote',
  offerRupees: '',
  mrpRupees: '',
};

export function buildPendingItemsPayload(
  pendingItems: QuotationLineItemDto[],
  edits: Record<string, PendingEdit>,
): { items: AdminQuotationItemResolveInput[] } | { error: string } {
  const payload: AdminQuotationItemResolveInput[] = [];
  for (const item of pendingItems) {
    const state = edits[item.id] ?? EMPTY_PENDING_EDIT;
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
      return { error: `Enter a valid price for ${item.productName}.` };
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
    return { error: 'Enter at least one price or mark an item Not Available.' };
  }
  return { items: payload };
}
