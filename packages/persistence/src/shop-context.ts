import { and, asc, desc, eq, sql } from 'drizzle-orm';
import type { PublicShopProfile, PublicShopSummary, ShopWithMembership } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { DEFAULT_SHOP_ID, shopMemberships, shops } from './shops.schema.js';
import { toShopDto } from './shops.helpers.js';

export async function listActiveShopMembershipsForUser(
  db: DbExecutor,
  userId: string,
): Promise<ShopWithMembership[]> {
  const rows = await db
    .select({ shop: shops, membership: shopMemberships })
    .from(shopMemberships)
    .innerJoin(shops, eq(shopMemberships.shopId, shops.id))
    .where(
      and(
        eq(shopMemberships.userId, userId),
        eq(shopMemberships.status, 'active'),
        eq(shops.status, 'active'),
      ),
    )
    .orderBy(desc(shops.isDefault), asc(shops.name));

  return rows.map((r) => toShopDto(r.shop, r.membership));
}

const PUBLIC_SHOP_COLUMNS = {
  id: shops.id,
  slug: shops.slug,
  name: shops.name,
  isDefault: shops.isDefault,
  tradingName: shops.tradingName,
  registeredAddress: shops.registeredAddress,
  contactEmail: shops.contactEmail,
  contactPhone: shops.contactPhone,
  websiteUrl: shops.websiteUrl,
  logoUrl: shops.logoUrl,
  autoIssueQuotations: shops.autoIssueQuotations,
  responseTimeframe: shops.responseTimeframe,
};

export async function findActivePublicShop(
  db: DbExecutor,
  slug?: string | null,
): Promise<PublicShopProfile | null> {
  const normalizedSlug = slug?.trim().toLowerCase();
  if (normalizedSlug) {
    const [row] = await db
      .select(PUBLIC_SHOP_COLUMNS)
      .from(shops)
      .where(and(eq(sql`lower(btrim(${shops.slug}))`, normalizedSlug), eq(shops.status, 'active')))
      .limit(1);
    return row ?? null;
  }

  const [defaultRow] = await db
    .select(PUBLIC_SHOP_COLUMNS)
    .from(shops)
    .where(and(eq(shops.isDefault, true), eq(shops.status, 'active')))
    .limit(1);
  if (defaultRow) return defaultRow;

  const [fallbackRow] = await db
    .select(PUBLIC_SHOP_COLUMNS)
    .from(shops)
    .where(and(eq(shops.id, DEFAULT_SHOP_ID), eq(shops.status, 'active')))
    .limit(1);
  return fallbackRow ?? null;
}

export async function listActivePublicShopsForSitemap(
  db: DbExecutor,
): Promise<PublicShopSummary[]> {
  const rows = await db
    .select({
      slug: shops.slug,
      name: shops.name,
      isDefault: shops.isDefault,
      updatedAt: shops.updatedAt,
    })
    .from(shops)
    .where(
      and(
        eq(shops.status, 'active'),
        sql`(${shops.isDefault} = true OR EXISTS (
          SELECT 1 FROM products p WHERE p.shop_id = ${shops.id} AND p.status = 'published'
        ))`,
      ),
    )
    .orderBy(desc(shops.isDefault), asc(shops.slug));

  return rows.map((r) => ({
    slug: r.slug,
    name: r.name,
    isDefault: r.isDefault,
    updatedAt: r.updatedAt.toISOString(),
  }));
}
