import { eq } from 'drizzle-orm';
import type { CompanyProfile, UpdateCompanyProfile } from '@palnadu/contracts';
import { companySettings } from './company.schema.js';
import { DEFAULT_SHOP_ID, shops } from './shops.schema.js';
import type { DbExecutor } from './client.js';

const DEFAULT_PROFILE: CompanyProfile = {
  companyName: 'Palnadu Solar & Electricals',
  tradingName: 'Palnadu Smart Systems',
  registeredAddress: 'Commercial Complex, Narasaraopet, Palnadu District, AP 522601',
  contactEmail: 'sales@palnadusmart.in',
  contactPhone: '+91 8647 222333',
  websiteUrl: 'https://palnadusmart.in',
  gstin: '37AAAAA0000A1Z5',
  logoUrl: null,
  quotationTerms:
    '1. Quotation valid for 15 days from issue date.\n2. Standard warranty applies per manufacturer specification.\n3. Goods once sold will not be accepted without prior RMA approval.',
  bankDetails: 'State Bank of India\nA/C No: 123456789012\nIFSC: SBIN0001234\nBranch: Narasaraopet',
};

function shopToCompanyProfile(shop: typeof shops.$inferSelect): CompanyProfile {
  return {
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
    autoIssueQuotations: shop.autoIssueQuotations,
    responseTimeframe: shop.responseTimeframe,
    updatedAt: shop.updatedAt.toISOString(),
  };
}

export async function getCompanyProfile(
  db: DbExecutor,
  shopId: string = DEFAULT_SHOP_ID,
): Promise<CompanyProfile> {
  const shopRows = await db.select().from(shops).where(eq(shops.id, shopId)).limit(1);
  const shop = shopRows[0];

  if (shop && !shop.isDefault) {
    return shopToCompanyProfile(shop);
  }

  if (shop && (shop.tradingName || shop.registeredAddress || shop.quotationTerms || shop.gstin)) {
    return shopToCompanyProfile(shop);
  }

  const rows = await db
    .select()
    .from(companySettings)
    .where(eq(companySettings.id, 'default'))
    .limit(1);

  if (rows[0]) {
    const row = rows[0];
    return {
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
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  if (shop) return shopToCompanyProfile(shop);

  const { updatedAt: _, ...fields } = DEFAULT_PROFILE;
  await db.insert(companySettings).values({ id: 'default', ...fields });
  return DEFAULT_PROFILE;
}

export async function updateCompanyProfile(
  db: DbExecutor,
  shopId: string,
  data: UpdateCompanyProfile,
): Promise<CompanyProfile> {
  const now = new Date();
  await db
    .update(shops)
    .set({
      ...(data.companyName !== undefined ? { name: data.companyName } : {}),
      ...(data.tradingName !== undefined ? { tradingName: data.tradingName } : {}),
      ...(data.registeredAddress !== undefined
        ? { registeredAddress: data.registeredAddress }
        : {}),
      ...(data.contactEmail !== undefined ? { contactEmail: data.contactEmail } : {}),
      ...(data.contactPhone !== undefined ? { contactPhone: data.contactPhone } : {}),
      ...(data.websiteUrl !== undefined ? { websiteUrl: data.websiteUrl } : {}),
      ...(data.gstin !== undefined ? { gstin: data.gstin } : {}),
      ...(data.logoUrl !== undefined ? { logoUrl: data.logoUrl } : {}),
      ...(data.quotationTerms !== undefined ? { quotationTerms: data.quotationTerms } : {}),
      ...(data.bankDetails !== undefined ? { bankDetails: data.bankDetails } : {}),
      ...(data.autoIssueQuotations !== undefined
        ? { autoIssueQuotations: data.autoIssueQuotations }
        : {}),
      ...(data.responseTimeframe !== undefined
        ? { responseTimeframe: data.responseTimeframe }
        : {}),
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
        .set({ ...data, updatedAt: now })
        .where(eq(companySettings.id, 'default'));
    }
  }

  return getCompanyProfile(db, shopId);
}
