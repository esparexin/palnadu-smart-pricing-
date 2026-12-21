import { and, eq, gt } from 'drizzle-orm';
import type { CustomerAddress, GuestProfileDto, GuestProfileUpdate } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { generateSessionToken, hashSessionToken } from './crypto.js';
import { guestSessions } from './schema.js';

export type GuestSessionRecord = typeof guestSessions.$inferSelect;

export function normalizeGuestEmail(email?: string | null): string | null {
  const clean = email?.trim().toLowerCase() || '';
  return clean.length > 0 ? clean : null;
}

export function toGuestProfileDto(session: GuestSessionRecord): GuestProfileDto {
  return {
    id: session.id,
    customerName: session.customerName ?? null,
    customerEmail: normalizeGuestEmail(session.customerEmail),
    customerPhone: session.customerPhone ?? null,
    customerAddress: session.customerAddress ?? null,
    expiresAt: session.expiresAt.toISOString(),
  };
}

export async function createGuestSession(
  db: DbExecutor,
  shopId: string,
  input: {
    expiresAt: Date;
    customerName?: string | null;
    customerEmail?: string | null;
    customerPhone?: string | null;
    customerAddress?: CustomerAddress | null;
  },
): Promise<{ session: GuestSessionRecord; sessionToken: string }> {
  const sessionToken = generateSessionToken();
  const normalizedEmail = normalizeGuestEmail(input.customerEmail);
  const [session] = await db
    .insert(guestSessions)
    .values({
      shopId,
      sessionTokenHash: hashSessionToken(sessionToken),
      customerName: input.customerName?.trim() || null,
      customerEmail: normalizedEmail,
      customerPhone: input.customerPhone?.trim() || null,
      customerAddress: input.customerAddress ?? null,
      expiresAt: input.expiresAt,
    })
    .returning();

  if (!session) throw new Error('Failed to create guest session');
  return { session, sessionToken };
}

export async function findValidGuestSessionByToken(
  db: DbExecutor,
  shopId: string,
  sessionToken: string,
  now = new Date(),
): Promise<GuestSessionRecord | null> {
  if (!sessionToken || sessionToken.trim().length === 0) return null;
  const [session] = await db
    .select()
    .from(guestSessions)
    .where(
      and(
        eq(guestSessions.shopId, shopId),
        eq(guestSessions.sessionTokenHash, hashSessionToken(sessionToken)),
        gt(guestSessions.expiresAt, now),
      ),
    )
    .limit(1);
  return session ?? null;
}

export async function refreshGuestSessionExpiry(
  db: DbExecutor,
  sessionId: string,
  expiresAt: Date,
): Promise<GuestSessionRecord | null> {
  const [updated] = await db
    .update(guestSessions)
    .set({ expiresAt, updatedAt: new Date() })
    .where(eq(guestSessions.id, sessionId))
    .returning();
  return updated ?? null;
}

export async function updateGuestProfile(
  db: DbExecutor,
  session: GuestSessionRecord,
  updates: GuestProfileUpdate,
): Promise<GuestSessionRecord> {
  const nextName =
    updates.customerName !== undefined
      ? updates.customerName?.trim() || null
      : session.customerName;
  const nextPhone =
    updates.customerPhone !== undefined
      ? updates.customerPhone?.trim() || null
      : session.customerPhone;
  const nextEmail =
    updates.customerEmail !== undefined
      ? normalizeGuestEmail(updates.customerEmail)
      : normalizeGuestEmail(session.customerEmail);
  const nextAddress =
    updates.customerAddress !== undefined ? updates.customerAddress : session.customerAddress;

  const [updated] = await db
    .update(guestSessions)
    .set({
      customerName: nextName,
      customerEmail: nextEmail,
      customerPhone: nextPhone,
      customerAddress: nextAddress,
      updatedAt: new Date(),
    })
    .where(eq(guestSessions.id, session.id))
    .returning();

  return updated ?? session;
}

export async function syncGuestSessionFromEnquiry(
  db: DbExecutor,
  session: GuestSessionRecord,
  input: {
    customerName: string;
    customerEmail?: string | null;
    customerPhone?: string | null;
    customerAddress?: CustomerAddress | null;
  },
  expiresAt: Date,
): Promise<GuestSessionRecord> {
  const submittedEmail = normalizeGuestEmail(input.customerEmail);
  const [updated] = await db
    .update(guestSessions)
    .set({
      customerName: input.customerName.trim() || session.customerName,
      customerEmail: submittedEmail ?? session.customerEmail,
      customerPhone: input.customerPhone?.trim() || session.customerPhone,
      customerAddress:
        input.customerAddress !== undefined ? input.customerAddress : session.customerAddress,
      expiresAt,
      updatedAt: new Date(),
    })
    .where(eq(guestSessions.id, session.id))
    .returning();

  return updated ?? session;
}
