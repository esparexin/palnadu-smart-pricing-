import {
  PRODUCT_IMAGE_LIMITS,
  resolveCanonicalBrand,
  type ProductImportUpdate,
  type ImportRowError,
  type PricingDiscountType,
} from '@palnadu/contracts';
import { resolveEffectivePricing } from './pricing.js';
import type { Target, Variant } from './import-targets.js';

export interface PlannedRow {
  rowNumber: number;
  raw: Record<string, string>;
  data: ProductImportUpdate;
  target?: Target;
  errors: ImportRowError[];
  changes: string[];
}

export function problem(row: PlannedRow, field: string, reason: string) {
  row.errors.push({ rowNumber: row.rowNumber, field, reason });
}

export function prices(data: ProductImportUpdate) {
  return {
    ...(data.mrpPaise !== undefined ? { mrpPaise: data.mrpPaise } : {}),
    ...(data.sellingPricePaise !== undefined ? { offerPricePaise: data.sellingPricePaise } : {}),
  };
}

function validateImages(row: PlannedRow) {
  const { data, target } = row;
  const count = data.imageUrls?.length ?? target?.images.length ?? 0;
  const { MIN_FOR_PUBLISHED: min, MAX_PER_PRODUCT: max } = PRODUCT_IMAGE_LIMITS;
  if ((data.status ?? target?.product.status) === 'published' && (count < min || count > max)) {
    problem(
      row,
      'status',
      `Published products must have between ${min} and ${max} images (found ${count})`,
    );
  }
}

function validateProduct(row: PlannedRow) {
  validateImages(row);
  const { data, target } = row;
  if (data.brandName && data.brandName !== target?.brandName) {
    const brand = resolveCanonicalBrand(data.brandName);
    if (brand.status === 'ambiguous')
      problem(row, 'brandName', `Ambiguous brand '${data.brandName}'. ${brand.reason}`);
  }
  if (target && data.categoryName) {
    const incomingCat = data.categoryName.trim().toLowerCase();
    const matchesExisting = target.categoryNames.some(
      (c) => c.trim().toLowerCase() === incomingCat,
    );
    if (!matchesExisting) {
      problem(row, 'categoryName', 'Use the product editor for category changes');
    }
  }
  if (data.imageUrls && target?.images.some((img) => img.variantId))
    problem(row, 'imageUrls', 'Cannot replace images linked to variants');
}

export function describeChanges(row: PlannedRow) {
  const { data, target, changes } = row;
  if (!target?.variant) validateProduct(row);
  if (!target) {
    changes.push(data.sku ? 'Create product with variant' : 'Create product');
    if (data.mrpPaise && (data.sellingPricePaise ?? 0) > data.mrpPaise)
      problem(row, 'sellingPricePaise', 'Selling price cannot exceed MRP');
    return;
  }
  describeFields(row, target);
  for (const [key, value] of Object.entries(prices(data))) {
    const previous = (target.variant ?? target.product)[key as 'mrpPaise' | 'offerPricePaise'];
    if (value !== previous) changes.push(`${key} → ${value}`);
  }
}

function describeFields(row: PlannedRow, target: Target) {
  const { data, changes } = row;
  const { variant, product } = target;
  const fields = {
    name: data.name,
    description: data.description,
    status: data.status,
    brandName: data.brandName,
    productRole: data.productRole,
    model: data.model,
    mpn: data.mpn,
    barcode: data.barcode,
    gtin: data.gtin,
  };
  const current = { ...product, brandName: target.brandName };
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined && value !== current[key as keyof typeof fields]) {
      if (variant) problem(row, key, 'Edit product details on a product row');
      else changes.push(key);
    }
  }
  if (variant && (data.imageUrls || data.categoryName))
    problem(row, 'variantId', 'Variant rows can only update prices');
  if (!variant && data.imageUrls) changes.push('Replace product images');
}

function effective(base: Target['product'], variant?: Variant) {
  return resolveEffectivePricing(
    { ...base, discountType: base.discountType as PricingDiscountType },
    variant
      ? { ...variant, discountType: variant.discountType as PricingDiscountType | null }
      : null,
  );
}

function checkGroup(group: PlannedRow[]) {
  const target = group[0].target!;
  const parent = group.find((r) => !r.target?.variant);
  const base = { ...target.product, ...prices(parent?.data ?? {}) };
  const overrides = new Map(group.map((r) => [r.target?.variant?.id, r]));
  let inherited = 0;
  try {
    effective(base);
    for (const variant of target.variants) {
      const update = overrides.get(variant.id);
      const next = { ...variant, ...prices(update?.data ?? {}) };
      const result = effective(base, next);
      if (
        parent &&
        (result.offerPricePaise !== (next.offerPricePaise ?? target.product.offerPricePaise) ||
          result.mrpPaise !== (next.mrpPaise ?? target.product.mrpPaise))
      )
        inherited++;
    }
    if (inherited) parent?.changes.push(`${inherited} variant(s) inherit changed prices`);
  } catch {
    for (const row of group)
      problem(row, 'pricing', 'Check combined product and variant prices, MRP and discounts');
  }
}

export function validatePrices(rows: PlannedRow[]) {
  const groups = new Map<string, PlannedRow[]>();
  for (const row of rows) {
    if (!row.target || row.errors.length) continue;
    const id = row.target.product.id;
    const group = groups.get(id) ?? [];
    group.push(row);
    groups.set(id, group);
  }
  for (const group of groups.values()) checkGroup(group);
}
