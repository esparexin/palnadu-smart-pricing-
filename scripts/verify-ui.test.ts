import { describe, expect, it } from 'vitest';
import {
  AdminQuotationListResponseSchema,
  GuestQuotationListResponseSchema,
  QuotationMetricsResponseSchema,
} from '../packages/contracts/src/index.js';
import { APP_ROUTE_MATRIX, MANDATORY_VIEWPORTS } from './verify-ui.js';
import { assertDomAuditClean } from './ui-verify/dom-checks.js';
import {
  FIXTURE_GUEST_PROFILE,
  FIXTURE_GUEST_QUOTATIONS,
  FIXTURE_PUBLIC_PRODUCTS,
  FIXTURE_QUOTATIONS,
  FIXTURE_QUOTATION_METRICS,
} from './ui-verify/fixtures.js';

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

  it('validates fixture quotation & metrics payloads against shared contracts', () => {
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

  it('flags horizontal overflow, overlap, clipping, and small mobile touch targets', () => {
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
    });
    expect(issues).toHaveLength(10);
  });
});
