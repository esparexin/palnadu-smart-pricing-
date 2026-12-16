import { describe, expect, it } from 'vitest';
import { DEFAULT_BASKET_STORAGE_KEY, getBasketStorageKey } from './basket-helpers.js';

describe('Basket Storage Tenant Isolation', () => {
  it('isolates basket storage keys across shop slugs and preserves default key', () => {
    expect(getBasketStorageKey()).toBe(DEFAULT_BASKET_STORAGE_KEY);
    expect(getBasketStorageKey(null)).toBe(DEFAULT_BASKET_STORAGE_KEY);
    expect(getBasketStorageKey('default')).toBe(DEFAULT_BASKET_STORAGE_KEY);
    expect(getBasketStorageKey('alpha-electronics')).toBe(
      `${DEFAULT_BASKET_STORAGE_KEY}:alpha-electronics`,
    );
    expect(getBasketStorageKey('BETA-CCTV ')).toBe(`${DEFAULT_BASKET_STORAGE_KEY}:beta-cctv`);
    expect(getBasketStorageKey('alpha-electronics')).not.toBe(getBasketStorageKey('beta-cctv'));
  });
});
