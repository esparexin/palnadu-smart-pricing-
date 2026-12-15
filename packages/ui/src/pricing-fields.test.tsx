import { describe, expect, it } from 'vitest';
import { productPricing } from './pricing-fields';

describe('Product pricing form conversion', () => {
  it.each([
    ['fixed', '12.34', 1234],
    ['percentage', '7.5', 750],
    ['none', '12.34', 0],
  ] as const)(
    'converts %s discounts for preview and submission',
    (discountType, input, expected) => {
      expect(
        productPricing({
          mrpRupees: '125.99',
          offerPriceRupees: '99.9',
          discountType,
          discountValueInput: input,
        }),
      ).toEqual({ mrpPaise: 12599, offerPricePaise: 9990, discountType, discountValue: expected });
    },
  );

  it('retains zero defaults for empty inputs', () => {
    expect(
      productPricing({
        mrpRupees: '',
        offerPriceRupees: '',
        discountType: 'fixed',
        discountValueInput: '',
      }),
    ).toEqual({ mrpPaise: 0, offerPricePaise: 0, discountType: 'fixed', discountValue: 0 });
  });
});
