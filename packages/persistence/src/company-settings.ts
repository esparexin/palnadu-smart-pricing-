import { eq } from 'drizzle-orm';
import {
  nullToUndefined,
  omitUndefined,
  SMARTQUOTE_BRAND,
  type CompanyProfile,
  type UpdateCompanyProfile,
} from '@palnadu/contracts';
import { companySettings } from './company.schema.js';
import { DEFAULT_SHOP_ID, shops } from './shops.schema.js';
import type { DbExecutor } from './client.js';

const EMPTY_FALLBACK_PROFILE: CompanyProfile = {
  companyName: SMARTQUOTE_BRAND.fullTitle,
  tradingName: null,
  registeredAddress: null,
  contactEmail: null,
  contactPhone: null,
  websiteUrl: null,
  gstin: null,
  logoUrl: null,
  quotationTerms: null,
  bankDetails: null,
  autoIssueQuotations: false,
  responseTimeframe: null,
};

function shopToCompanyProfile(shop: typeof shops.$inferSelect): CompanyProfile {
  return omitUndefined({
    companyName: shop.name,
    tradingName: shop.tradingName,
    registeredAddress: shop.registeredAddress,
    contactEmail: shop.contactEmail,
    contactPhone: shop.contactPhone,
    websiteUrl: shop.websiteUrl,
    gstin: shop.gstin,
    logoUrl: shop.logoUrl,
    quotationTerms: shop.quotationTerms,
    bankDetails: shop.bankDetails,
    autoIssueQuotations: nullToUndefined(shop.autoIssueQuotations),
    responseTimeframe: shop.responseTimeframe,
    updatedAt: shop.updatedAt?.toISOString(),
  }) as CompanyProfile;
}

export async function getCompanyProfile(
  db: DbExecutor,
  shopId: string = DEFAULT_SHOP_ID,
): Promise<CompanyProfile> {
  const shopRows = await db.select().from(shops).where(eq(shops.id, shopId)).limit(1);
  const shop = shopRows[0];
  if (shop) {
    return shopToCompanyProfile(shop);
  }

  const rows = await db
    .select()
    .from(companySettings)
    .where(eq(companySettings.id, 'default'))
    .limit(1);

  if (rows[0]) {
    const row = rows[0];
    return omitUndefined({
      companyName: row.companyName,
      tradingName: row.tradingName,
      registeredAddress: row.registeredAddress,
      contactEmail: row.contactEmail,
      contactPhone: row.contactPhone,
      websiteUrl: row.websiteUrl,
      gstin: row.gstin,
      logoUrl: row.logoUrl,
      quotationTerms: row.quotationTerms,
      bankDetails: row.bankDetails,
      updatedAt: row.updatedAt?.toISOString(),
    }) as CompanyProfile;
  }

  return EMPTY_FALLBACK_PROFILE;
}

export async function updateCompanyProfile(
  db: DbExecutor,
  shopId: string,
  data: UpdateCompanyProfile,
): Promise<CompanyProfile> {
  const now = new Date();
  const { companyName, ...rest } = data;
  await db
    .update(shops)
    .set({
      ...omitUndefined(rest),
      ...(companyName !== undefined ? { name: companyName } : {}),
      updatedAt: now,
    })
    .where(eq(shops.id, shopId));

  if (shopId === DEFAULT_SHOP_ID) {
    const existing = await db
      .select({ id: companySettings.id })
      .from(companySettings)
      .where(eq(companySettings.id, 'default'))
      .limit(1);
    if (existing.length > 0) {
      await db
        .update(companySettings)
        .set({ ...omitUndefined(data), updatedAt: now })
        .where(eq(companySettings.id, 'default'));
    }
  }

  return getCompanyProfile(db, shopId);
}
