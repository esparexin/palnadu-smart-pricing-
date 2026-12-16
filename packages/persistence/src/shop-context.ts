import { and, asc, desc, eq, sql } from 'drizzle-orm';
import type { ShopWithMembership } from '@palnadu/contracts';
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

export async function findActivePublicShop(
  db: DbExecutor,
  slug?: string | null,
): Promise<{ id: string; slug: string; name: string; isDefault: boolean } | null> {
  const normalizedSlug = slug?.trim().toLowerCase();
  if (normalizedSlug) {
    const [row] = await db
      .select({ id: shops.id, slug: shops.slug, name: shops.name, isDefault: shops.isDefault })
      .from(shops)
      .where(and(eq(sql`lower(btrim(${shops.slug}))`, normalizedSlug), eq(shops.status, 'active')))
      .limit(1);
    return row ?? null;
  }

  const [defaultRow] = await db
    .select({ id: shops.id, slug: shops.slug, name: shops.name, isDefault: shops.isDefault })
    .from(shops)
    .where(and(eq(shops.isDefault, true), eq(shops.status, 'active')))
    .limit(1);
  if (defaultRow) return defaultRow;

  const [fallbackRow] = await db
    .select({ id: shops.id, slug: shops.slug, name: shops.name, isDefault: shops.isDefault })
    .from(shops)
    .where(and(eq(shops.id, DEFAULT_SHOP_ID), eq(shops.status, 'active')))
    .limit(1);
  return fallbackRow ?? null;
}
