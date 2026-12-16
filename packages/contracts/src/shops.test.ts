import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  AdminShopCreateSchema,
  AdminShopUpdateSchema,
  isReservedShopSlug,
  LEGAL_DOCUMENT_VERSIONS,
  RESERVED_SHOP_SLUGS,
  ShopSlugSchema,
} from './shops.js';

describe('Shop Contracts (packages/contracts)', () => {
  it('protects reserved slugs case-insensitively and accepts valid storefront slugs', () => {
    for (const reserved of RESERVED_SHOP_SLUGS) {
      expect(isReservedShopSlug(reserved)).toBe(true);
      expect(isReservedShopSlug(reserved.toUpperCase())).toBe(true);
      expect(() => ShopSlugSchema.parse(reserved)).toThrow(/reserved/i);
    }

    expect(ShopSlugSchema.parse('vijayawada-electricals')).toBe('vijayawada-electricals');
  });

  it('requires terms acceptance and strips/rejects privileged fields on creation', () => {
    const valid = AdminShopCreateSchema.parse({
      name: '  Sri Sai CCTV & Solar  ',
      slug: 'sri-sai-cctv',
      contactEmail: 'Sales@SriSai.in ',
      websiteUrl: 'https://srisai.in',
      logoUrl: '/brands/hikvision.svg',
      acceptTerms: true,
      idempotencyKey: randomUUID(),
    });

    expect(valid.name).toBe('Sri Sai CCTV & Solar');
    expect(valid.contactEmail).toBe('sales@srisai.in');
    expect(valid.termsVersion).toBe(LEGAL_DOCUMENT_VERSIONS.TERMS);
    expect(valid.privacyVersion).toBe(LEGAL_DOCUMENT_VERSIONS.PRIVACY);

    expect(() =>
      AdminShopCreateSchema.parse({ name: 'Test Shop', slug: 'test-shop', acceptTerms: false }),
    ).toThrow();

    expect(() =>
      AdminShopCreateSchema.parse({
        name: 'Test Shop',
        slug: 'test-shop',
        acceptTerms: true,
        isDefault: true,
      }),
    ).toThrow();

    expect(() =>
      AdminShopCreateSchema.parse({
        name: 'Test Shop',
        slug: 'test-shop',
        acceptTerms: true,
        role: 'owner',
      }),
    ).toThrow();
  });

  it('rejects unsafe javascript URLs on shop profile fields', () => {
    expect(() => AdminShopUpdateSchema.parse({ websiteUrl: 'javascript:alert(1)' })).toThrow();
    expect(() => AdminShopUpdateSchema.parse({ logoUrl: 'javascript:alert(1)' })).toThrow();
  });
});
