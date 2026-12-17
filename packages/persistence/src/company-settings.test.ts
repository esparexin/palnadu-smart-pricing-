import { describe, expect, it, vi } from 'vitest';
import { CompanyProfileSchema, SMARTQUOTE_BRAND } from '@palnadu/contracts';
import { getCompanyProfile } from './company-settings.js';
import type { DbExecutor } from './client.js';

function createDbStub(shopRow: unknown, legacyRow: unknown): DbExecutor {
  let call = 0;
  return {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: vi.fn(async () => {
            call += 1;
            if (call === 1) return shopRow ? [shopRow] : [];
            return legacyRow ? [legacyRow] : [];
          }),
        })),
      })),
    })),
  } as unknown as DbExecutor;
}

describe('getCompanyProfile SSOT', () => {
  it('returns the shop row directly without hardcoded legacy fallbacks', async () => {
    const updatedAt = new Date('2026-12-16T08:00:00.000Z');
    const db = createDbStub(
      {
        id: '00000000-0000-4000-8000-000000000001',
        name: 'My Real Shop',
        slug: 'my-real-shop',
        status: 'active',
        isDefault: true,
        tradingName: null,
        registeredAddress: null,
        contactEmail: 'owner@realshop.test',
        contactPhone: null,
        websiteUrl: null,
        gstin: null,
        logoUrl: null,
        quotationTerms: null,
        bankDetails: null,
        autoIssueQuotations: true,
        responseTimeframe: 'Within 2 hours',
        updatedAt,
      },
      { companyName: 'Legacy Dummy Name' },
    );

    const profile = await getCompanyProfile(db, '00000000-0000-4000-8000-000000000001');
    expect(profile.companyName).toBe('My Real Shop');
    expect(profile.gstin).toBeNull();
    expect(profile.bankDetails).toBeNull();
    expect(profile.autoIssueQuotations).toBe(true);
  });

  it('returns a neutral SmartQuote fallback without dummy GSTIN or bank data when absent', async () => {
    const db = createDbStub(null, null);
    const profile = await getCompanyProfile(db, '00000000-0000-4000-8000-000000000099');
    expect(profile.companyName).toBe(SMARTQUOTE_BRAND.fullTitle);
    expect(profile.gstin).toBeNull();
    expect(profile.bankDetails).toBeNull();
  });

  it('normalizes legacy null non-nullable optional fields to undefined for schema symmetry', async () => {
    const db = createDbStub(
      {
        id: '00000000-0000-4000-8000-000000000001',
        name: 'Legacy Shop',
        slug: 'legacy-shop',
        status: 'active',
        isDefault: true,
        tradingName: null,
        registeredAddress: null,
        contactEmail: null,
        contactPhone: null,
        websiteUrl: null,
        gstin: null,
        logoUrl: null,
        quotationTerms: null,
        bankDetails: null,
        autoIssueQuotations: null,
        responseTimeframe: null,
        updatedAt: new Date('2026-12-16T08:00:00.000Z'),
      },
      null,
    );
    const profile = await getCompanyProfile(db, '00000000-0000-4000-8000-000000000001');
    expect('autoIssueQuotations' in profile).toBe(false);
    expect(() => CompanyProfileSchema.parse(profile)).not.toThrow();
  });
});
