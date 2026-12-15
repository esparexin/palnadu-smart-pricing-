import { describe, expect, it } from 'vitest';
import { calculateQuotationLines } from './quotation-calculation.js';
import type { products, productVariants } from './schema.js';

const product = {
  id: 'product',
  name: 'Original',
  slug: 'original',
  unit: 'piece',
  mrpPaise: 10000,
  offerPricePaise: 8000,
  discountType: 'percentage',
  discountValue: 1000,
} as typeof products.$inferSelect;
const variant = {
  id: 'variant',
  productId: 'product',
  model: 'Original model',
  sku: 'SKU',
  mrpPaise: null,
  offerPricePaise: null,
  discountType: null,
  discountValue: null,
} as typeof productVariants.$inferSelect;

describe('quotation line integrity', () => {
  it('rejects a variant belonging to another product', () => {
    expect(() =>
      calculateQuotationLines(
        [{ productId: product.id, variantId: variant.id, quantity: 1 }],
        new Map([[product.id, product]]),
        new Map([[variant.id, { ...variant, productId: 'other' }]]),
      ),
    ).toThrow('not available for quotation');
  });
  it('captures independent descriptions and authoritative prices', () => {
    const source = { ...product };
    const lines = calculateQuotationLines(
      [{ productId: source.id, variantId: variant.id, quantity: 2 }],
      new Map([[source.id, source]]),
      new Map([[variant.id, variant]]),
    );
    source.name = 'Changed';
    expect(lines[0]).toMatchObject({
      productName: 'Original',
      productSlug: 'original',
      variantModel: 'Original model',
      sku: 'SKU',
      finalUnitPricePaise: 7200,
      lineTotalPaise: 14400,
    });
  });
});
