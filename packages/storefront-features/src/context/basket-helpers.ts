import type { CustomerEnquiryItem, PublicProductDto } from '@palnadu/contracts';

export const DEFAULT_BASKET_STORAGE_KEY = 'palnadu_quote_basket';

export function getBasketStorageKey(shopSlug?: string | null): string {
  const normalized = shopSlug?.trim().toLowerCase();
  if (!normalized || normalized === 'default') {
    return DEFAULT_BASKET_STORAGE_KEY;
  }
  return `${DEFAULT_BASKET_STORAGE_KEY}:${normalized}`;
}

export interface BasketItem {
  itemType?: 'catalogue' | 'unlisted';
  productId: string;
  productName: string;
  productSlug: string;
  model: string | null;
  unit: string;
  variantId: string | null;
  variantModel: string | null;
  requestedSpecs?: string | null;
  sku: string | null;
  quantity: number;
  imageUrl: string | null;
}

export function toCustomerEnquiryItem(item: BasketItem): CustomerEnquiryItem {
  if (item.itemType === 'unlisted') {
    return {
      itemType: 'unlisted',
      productName: item.productName,
      variantModel: item.variantModel || item.model || null,
      unit: item.unit || 'piece',
      requestedSpecs: item.requestedSpecs || null,
      quantity: item.quantity,
    };
  }
  return {
    itemType: 'catalogue',
    productId: item.productId,
    variantId: item.variantId || null,
    quantity: item.quantity,
  };
}

export function addItemToBasket(
  items: BasketItem[],
  newItem: Omit<BasketItem, 'quantity'>,
  quantity = 1,
): BasketItem[] {
  const qty = Math.max(1, quantity);
  const existingIdx = items.findIndex(
    (i) =>
      i.productId === newItem.productId && (i.variantId ?? null) === (newItem.variantId ?? null),
  );

  if (existingIdx >= 0) {
    const updated = [...items];
    const existing = updated[existingIdx]!;
    updated[existingIdx] = {
      ...existing,
      quantity: existing.quantity + qty,
    };
    return updated;
  }

  return [...items, { ...newItem, quantity: qty }];
}

export function updateBasketItemQuantity(
  items: BasketItem[],
  productId: string,
  variantId: string | null | undefined,
  quantity: number,
): BasketItem[] {
  if (quantity <= 0) {
    return removeBasketItem(items, productId, variantId);
  }

  return items.map((i) => {
    if (i.productId === productId && (i.variantId ?? null) === (variantId ?? null)) {
      return { ...i, quantity };
    }
    return i;
  });
}

export function removeBasketItem(
  items: BasketItem[],
  productId: string,
  variantId?: string | null,
): BasketItem[] {
  return items.filter(
    (i) => !(i.productId === productId && (i.variantId ?? null) === (variantId ?? null)),
  );
}

export function calculateBasketItemCount(items: BasketItem[]): number {
  return items.reduce((acc, i) => acc + i.quantity, 0);
}

export function quoteItem(
  product: PublicProductDto,
  variant?: PublicProductDto['variants'][number],
): Omit<BasketItem, 'quantity'> {
  const image = product.images.find((item) => item.isPrimary) ?? product.images[0];
  return {
    productId: product.id,
    productName: product.name,
    productSlug: product.slug,
    model: product.model,
    unit: product.unit,
    variantId: variant?.id ?? null,
    variantModel: variant?.model ?? null,
    sku: variant?.sku ?? null,
    imageUrl: image?.url ?? null,
  };
}
