import { and, eq, sql } from 'drizzle-orm';
import {
  isReservedShopSlug,
  LEGAL_DOCUMENT_VERSIONS,
  OWNER_DEFAULT_PERMISSIONS,
  validateNewPassword,
  validateNewPin,
  type OwnerRegisterRequest,
  type ShopWithMembership,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { findAdminUserByNormalizedEmail, type SafeAdminUser } from './auth.js';
import { issueAuthToken, OwnerAuthError, type OwnerAuthErrorCode } from './auth-recovery.js';
import { hashPassword, hashSessionToken } from './crypto.js';
import { adminSessions, adminUsers, shopMemberships, shops } from './schema.js';
import { findShopByNormalizedSlug } from './shops.js';
import { handleShopUniqueViolation, toShopDto } from './shops.helpers.js';

export { OwnerAuthError, type OwnerAuthErrorCode };

export async function registerShopOwner(
  db: DbExecutor,
  input: OwnerRegisterRequest,
  sessionToken: string,
  sessionExpiresAt: Date,
): Promise<{ user: SafeAdminUser; shop: ShopWithMembership; verificationToken: string }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const trimmedName = input.name.trim();
  const normalizedSlug = input.shopSlug.trim().toLowerCase();

  if (isReservedShopSlug(normalizedSlug)) {
    throw new OwnerAuthError('RESERVED_SHOP_SLUG', 400, 'This shop URL slug is reserved');
  }
  if (
    input.termsVersion !== LEGAL_DOCUMENT_VERSIONS.TERMS ||
    input.privacyVersion !== LEGAL_DOCUMENT_VERSIONS.PRIVACY
  ) {
    throw new OwnerAuthError(
      'INVALID_TERMS_VERSION',
      400,
      'Current Terms & Privacy version must be accepted',
    );
  }

  const secret = input.pin ?? input.password;
  if (!secret) {
    throw new OwnerAuthError('WEAK_PIN', 400, 'A 6-digit security PIN is required');
  }
  if (input.pin !== undefined) {
    const pinIssue = validateNewPin(input.pin);
    if (pinIssue) {
      throw new OwnerAuthError('WEAK_PIN', 400, pinIssue);
    }
  } else {
    const passwordIssue = validateNewPassword(secret, {
      email: normalizedEmail,
      name: trimmedName,
    });
    if (passwordIssue) {
      throw new OwnerAuthError('WEAK_PASSWORD', 400, passwordIssue);
    }
  }

  const passwordHash = await hashPassword(secret);
  const run = async (tx: DbExecutor) => {
    const existingEmail = await findAdminUserByNormalizedEmail(tx, normalizedEmail);
    if (existingEmail) {
      throw new OwnerAuthError(
        'EMAIL_ALREADY_REGISTERED',
        409,
        'An account with this email already exists',
      );
    }
    if (await findShopByNormalizedSlug(tx, normalizedSlug)) {
      throw new OwnerAuthError('SHOP_SLUG_CONFLICT', 409, 'A shop with this URL slug exists');
    }

    const [createdUser] = await tx
      .insert(adminUsers)
      .values({
        email: normalizedEmail,
        name: trimmedName,
        passwordHash,
        status: 'active',
        accountType: 'shop_owner',
        emailVerifiedAt: null,
        permissions: [...OWNER_DEFAULT_PERMISSIONS],
      })
      .returning();

    const [createdShop] = await tx
      .insert(shops)
      .values({
        name: input.shopName.trim(),
        slug: normalizedSlug,
        status: 'active',
        isDefault: false,
        contactEmail: normalizedEmail,
        contactPhone: input.contactPhone?.trim() || null,
        registeredAddress: input.registeredAddress?.trim() || null,
        termsVersion: input.termsVersion,
        privacyVersion: input.privacyVersion,
        termsAcceptedAt: new Date(),
        termsAcceptedByUserId: createdUser!.id,
        createdByUserId: createdUser!.id,
      })
      .returning();

    const [membership] = await tx
      .insert(shopMemberships)
      .values({
        shopId: createdShop!.id,
        userId: createdUser!.id,
        role: 'owner',
        status: 'active',
      })
      .returning();

    await tx.insert(adminSessions).values({
      userId: createdUser!.id,
      sessionTokenHash: hashSessionToken(sessionToken),
      expiresAt: sessionExpiresAt,
    });

    const { rawToken: verificationToken } = await issueAuthToken(
      tx,
      createdUser!.id,
      'email_verification',
    );

    return {
      user: createdUser as SafeAdminUser,
      shop: toShopDto(createdShop!, membership!),
      verificationToken,
    };
  };

  try {
    return 'transaction' in db && typeof db.transaction === 'function'
      ? await db.transaction((tx) => run(tx as DbExecutor))
      : await run(db);
  } catch (err) {
    if (err instanceof OwnerAuthError) throw err;
    handleShopUniqueViolation(err);
  }
}

export async function updateUserDisplayName(
  db: DbExecutor,
  userId: string,
  name: string,
): Promise<SafeAdminUser> {
  const trimmed = name.trim();
  const [updated] = await db
    .update(adminUsers)
    .set({ name: trimmed, updatedAt: sql`now()` })
    .where(and(eq(adminUsers.id, userId), eq(adminUsers.status, 'active')))
    .returning();
  if (!updated) {
    throw new OwnerAuthError('NOT_FOUND', 404, 'Active user account not found');
  }
  return updated as SafeAdminUser;
}
