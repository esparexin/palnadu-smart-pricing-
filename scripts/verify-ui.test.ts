import { describe, expect, it } from 'vitest';
import {
  AdminProductListResponseSchema,
  AdminQuotationListResponseSchema,
  BrandListResponseSchema,
  CategoryListResponseSchema,
  GuestQuotationListResponseSchema,
  MasterModelListResponseSchema,
  MasterUnitListResponseSchema,
  PublicProductListResponseSchema,
  PublicShopProfileSchema,
  QuotationMetricsResponseSchema,
} from '../packages/contracts/src/index.js';
import { APP_ROUTE_MATRIX, MANDATORY_VIEWPORTS } from './verify-ui.ts';
import { assertDomAuditClean } from './ui-verify/dom-checks.ts';
import {
  FIXTURE_ADMIN_PRODUCTS,
  FIXTURE_BRANDS,
  FIXTURE_CATEGORIES,
  FIXTURE_GUEST_PROFILE,
  FIXTURE_GUEST_QUOTATIONS,
  FIXTURE_MODELS,
  FIXTURE_PUBLIC_PRODUCTS,
  FIXTURE_PUBLIC_SHOP,
  FIXTURE_QUOTATIONS,
  FIXTURE_QUOTATION_METRICS,
  FIXTURE_UNITS,
} from './ui-verify/fixtures.ts';

describe('UI verification suite contracts', () => {
  it('covers all 3 frontend apps and all 11 mandatory widths plus iPhone 13 Mini & landscape', () => {
    expect(APP_ROUTE_MATRIX.map((a) => a.app).sort()).toEqual(['admin', 'storefront', 'web']);
    const widths = new Set<number>(MANDATORY_VIEWPORTS.map((v) => v.width));
    for (const required of [320, 360, 375, 390, 430, 768, 1024, 1280, 1366, 1440, 1920]) {
      expect(widths.has(required)).toBe(true);
    }
    expect(MANDATORY_VIEWPORTS.some((v) => v.width === 375 && v.height === 812)).toBe(true);
    expect(MANDATORY_VIEWPORTS.some((v) => v.width === 667 && v.height === 375)).toBe(true);
  });

  it('never exposes private pricing fields in synthetic public product fixtures', () => {
    const serialized = JSON.stringify(FIXTURE_PUBLIC_PRODUCTS);
    expect(serialized).not.toMatch(/mrpPaise|offerPricePaise|discountType|discountValue|costPrice/);
  });

  it('validates all public & admin fixture payloads against shared contracts', () => {
    expect(() => PublicShopProfileSchema.parse(FIXTURE_PUBLIC_SHOP)).not.toThrow();
    expect(() =>
      PublicProductListResponseSchema.parse({
        items: FIXTURE_PUBLIC_PRODUCTS,
        total: FIXTURE_PUBLIC_PRODUCTS.length,
      }),
    ).not.toThrow();
    expect(() =>
      BrandListResponseSchema.parse({ items: FIXTURE_BRANDS, total: FIXTURE_BRANDS.length }),
    ).not.toThrow();
    expect(() =>
      CategoryListResponseSchema.parse({
        items: FIXTURE_CATEGORIES,
        total: FIXTURE_CATEGORIES.length,
      }),
    ).not.toThrow();
    expect(() =>
      MasterUnitListResponseSchema.parse({ items: FIXTURE_UNITS, total: FIXTURE_UNITS.length }),
    ).not.toThrow();
    expect(() =>
      MasterModelListResponseSchema.parse({ items: FIXTURE_MODELS, total: FIXTURE_MODELS.length }),
    ).not.toThrow();
    expect(() =>
      AdminProductListResponseSchema.parse({
        items: FIXTURE_ADMIN_PRODUCTS,
        total: FIXTURE_ADMIN_PRODUCTS.length,
      }),
    ).not.toThrow();
    expect(() =>
      GuestQuotationListResponseSchema.parse({
        profile: FIXTURE_GUEST_PROFILE,
        quotations: FIXTURE_GUEST_QUOTATIONS,
      }),
    ).not.toThrow();
    expect(() =>
      AdminQuotationListResponseSchema.parse({
        items: FIXTURE_QUOTATIONS,
        total: FIXTURE_QUOTATIONS.length,
      }),
    ).not.toThrow();
    expect(() => QuotationMetricsResponseSchema.parse(FIXTURE_QUOTATION_METRICS)).not.toThrow();
  });

  it('flags horizontal overflow, overlap, clipping, small touch targets, and WCAG low contrast', () => {
    const issues = assertDomAuditClean('storefront / @375x812', {
      overflowPx: 12,
      hasMain: false,
      h1Count: 0,
      hasSkipLink: false,
      unlabeledButtons: ['<button></button>'],
      unlabeledInputs: ['<input type="text">'],
      brokenImages: 1,
      clippedControls: ['button:Submit'],
      overlaps: ['a:Cart <-> button:Menu'],
      smallTouchTargets: ['button:Add (40x32)'],
      lowContrastElements: ['span("Muted") 2.50:1'],
    });
    expect(issues).toHaveLength(11);
  });
});
