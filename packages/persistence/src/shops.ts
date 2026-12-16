import { and, asc, desc, eq, sql } from 'drizzle-orm';
import {
  isReservedShopSlug,
  LEGAL_DOCUMENT_VERSIONS,
  type AdminShopCreate,
  type AdminShopUpdate,
  type ShopMembershipRole,
  type ShopWithMembership,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { DEFAULT_SHOP_ID, shopMemberships, shops } from './shops.schema.js';
import {
  buildShopProfilePatch,
  handleShopUniqueViolation,
  ShopServiceError,
  toShopDto,
} from './shops.helpers.js';

export { DEFAULT_SHOP_ID, DEFAULT_SHOP_SLUG } from './shops.schema.js';
export { ShopServiceError, type ShopErrorCode } from './shops.helpers.js';

export async function findShopByNormalizedSlug(db: DbExecutor, slug: string) {
  const normalized = slug.trim().toLowerCase();
  const rows = await db
    .select()
    .from(shops)
    .where(eq(sql`lower(btrim(${shops.slug}))`, normalized))
    .limit(1);
  return rows[0] ?? null;
}

export async function assignShopMembership(
  db: DbExecutor,
  input: { shopId?: string; userId: string; role: ShopMembershipRole },
) {
  const shopId = input.shopId ?? DEFAULT_SHOP_ID;
  const [created] = await db
    .insert(shopMemberships)
    .values({ shopId, userId: input.userId, role: input.role, status: 'active' })
    .onConflictDoNothing({ target: [shopMemberships.shopId, shopMemberships.userId] })
    .returning();
  return created ?? null;
}

export async function listShopsForUser(
  db: DbExecutor,
  userId: string,
  isSuperAdmin: boolean,
): Promise<ShopWithMembership[]> {
  if (isSuperAdmin) {
    const rows = await db
      .select({ shop: shops, membership: shopMemberships })
      .from(shops)
      .leftJoin(
        shopMemberships,
        and(eq(shopMemberships.shopId, shops.id), eq(shopMemberships.userId, userId)),
      )
      .orderBy(desc(shops.isDefault), asc(shops.name));
    return rows.map((r) => toShopDto(r.shop, r.membership));
  }

  const rows = await db
    .select({ shop: shops, membership: shopMemberships })
    .from(shopMemberships)
    .innerJoin(shops, eq(shopMemberships.shopId, shops.id))
    .where(and(eq(shopMemberships.userId, userId), eq(shopMemberships.status, 'active')))
    .orderBy(desc(shops.isDefault), asc(shops.name));
  return rows.map((r) => toShopDto(r.shop, r.membership));
}

export async function findShopForUser(
  db: DbExecutor,
  shopId: string,
  userId: string,
  isSuperAdmin: boolean,
): Promise<ShopWithMembership | null> {
  if (isSuperAdmin) {
    const rows = await db
      .select({ shop: shops, membership: shopMemberships })
      .from(shops)
      .leftJoin(
        shopMemberships,
        and(eq(shopMemberships.shopId, shops.id), eq(shopMemberships.userId, userId)),
      )
      .where(eq(shops.id, shopId))
      .limit(1);
    return rows[0] ? toShopDto(rows[0].shop, rows[0].membership) : null;
  }

  const rows = await db
    .select({ shop: shops, membership: shopMemberships })
    .from(shopMemberships)
    .innerJoin(shops, eq(shopMemberships.shopId, shops.id))
    .where(
      and(
        eq(shopMemberships.shopId, shopId),
        eq(shopMemberships.userId, userId),
        eq(shopMemberships.status, 'active'),
      ),
    )
    .limit(1);
  return rows[0] ? toShopDto(rows[0].shop, rows[0].membership) : null;
}

async function resolveIdempotentShopReplay(
  tx: DbExecutor,
  userId: string,
  normalizedSlug: string,
  idempotencyKey?: string,
): Promise<ShopWithMembership | null> {
  if (!idempotencyKey) return null;
  const rows = await tx
    .select()
    .from(shops)
    .where(eq(shops.idempotencyKey, idempotencyKey))
    .limit(1);
  const existing = rows[0];
  if (!existing) return null;
  if (existing.createdByUserId !== userId || existing.slug !== normalizedSlug) {
    throw new ShopServiceError('IDEMPOTENCY_CONFLICT', 409, 'Duplicate shop submission conflict');
  }
  const memberRows = await tx
    .select()
    .from(shopMemberships)
    .where(and(eq(shopMemberships.shopId, existing.id), eq(shopMemberships.userId, userId)))
    .limit(1);
  return toShopDto(existing, memberRows[0] ?? null);
}

export async function createShopWithOwnerMembership(
  db: DbExecutor,
  userId: string,
  input: AdminShopCreate,
): Promise<{ shop: ShopWithMembership; isReplay: boolean }> {
  const normalizedSlug = input.slug.trim().toLowerCase();
  if (isReservedShopSlug(normalizedSlug)) {
    throw new ShopServiceError('RESERVED_SHOP_SLUG', 400, 'Shop URL slug is reserved');
  }
  if (
    input.termsVersion !== LEGAL_DOCUMENT_VERSIONS.TERMS ||
    input.privacyVersion !== LEGAL_DOCUMENT_VERSIONS.PRIVACY
  ) {
    throw new ShopServiceError(
      'INVALID_TERMS_VERSION',
      400,
      'Current Terms & Privacy version must be accepted',
    );
  }

  const run = async (tx: DbExecutor) => {
    const replay = await resolveIdempotentShopReplay(
      tx,
      userId,
      normalizedSlug,
      input.idempotencyKey,
    );
    if (replay) return { shop: replay, isReplay: true };
    if (await findShopByNormalizedSlug(tx, normalizedSlug)) {
      throw new ShopServiceError(
        'SHOP_SLUG_CONFLICT',
        409,
        'A shop with this URL slug already exists',
      );
    }

    const [createdShop] = await tx
      .insert(shops)
      .values({
        name: input.name.trim(),
        slug: normalizedSlug,
        status: 'active',
        isDefault: false,
        ...buildShopProfilePatch(input),
        termsVersion: input.termsVersion,
        privacyVersion: input.privacyVersion,
        termsAcceptedAt: new Date(),
        termsAcceptedByUserId: userId,
        idempotencyKey: input.idempotencyKey ?? null,
        createdByUserId: userId,
      })
      .returning();

    const [createdMembership] = await tx
      .insert(shopMemberships)
      .values({ shopId: createdShop!.id, userId, role: 'owner', status: 'active' })
      .returning();

    return { shop: toShopDto(createdShop!, createdMembership!), isReplay: false };
  };

  try {
    return 'transaction' in db && typeof db.transaction === 'function'
      ? await db.transaction((tx) => run(tx as DbExecutor))
      : await run(db);
  } catch (err) {
    handleShopUniqueViolation(err);
  }
}

export async function updateShopProfileForUser(
  db: DbExecutor,
  shopId: string,
  userId: string,
  input: AdminShopUpdate,
  isSuperAdmin: boolean,
): Promise<ShopWithMembership> {
  const existing = await findShopForUser(db, shopId, userId, isSuperAdmin);
  if (!existing) {
    throw new ShopServiceError('NOT_FOUND', 404, 'Shop not found');
  }
  if (!isSuperAdmin && existing.membership?.role !== 'owner') {
    throw new ShopServiceError('FORBIDDEN', 403, 'Only shop owners can update shop profile');
  }
  const [updated] = await db
    .update(shops)
    .set(buildShopProfilePatch(input))
    .where(eq(shops.id, shopId))
    .returning();
  if (!updated) {
    throw new ShopServiceError('NOT_FOUND', 404, 'Shop not found');
  }
  return toShopDto(updated, existing.membership);
}
