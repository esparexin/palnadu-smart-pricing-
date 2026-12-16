import { describe, expect, it } from 'vitest';
import { addItemToBasket, toCustomerEnquiryItem, type BasketItem } from './basket-helpers.js';

describe('smart quotation basket helpers', () => {
  it('supports mixed catalogue and unlisted items without dummy product IDs', () => {
    let items: BasketItem[] = [];
    items = addItemToBasket(
      items,
      {
        productId: '11111111-1111-4111-8111-111111111111',
        productName: '4MP Camera',
        productSlug: '4mp-camera',
        model: 'CAM-4MP',
        unit: 'pc',
        variantId: null,
        variantModel: null,
        sku: 'CAM-4',
        imageUrl: null,
      },
      2,
    );
    items = addItemToBasket(
      items,
      {
        itemType: 'unlisted',
        productId: 'unlisted-1',
        productName: 'Outdoor Weatherproof Rack',
        productSlug: 'unlisted',
        model: 'RACK-9U',
        unit: 'unit',
        variantId: null,
        variantModel: 'RACK-9U',
        requestedSpecs: 'IP65 with cooling fan',
        sku: null,
        imageUrl: null,
      },
      1,
    );

    const payload = items.map(toCustomerEnquiryItem);
    expect(payload).toEqual([
      {
        itemType: 'catalogue',
        productId: '11111111-1111-4111-8111-111111111111',
        variantId: null,
        quantity: 2,
      },
      {
        itemType: 'unlisted',
        productName: 'Outdoor Weatherproof Rack',
        variantModel: 'RACK-9U',
        unit: 'unit',
        requestedSpecs: 'IP65 with cooling fan',
        quantity: 1,
      },
    ]);
  });
});
