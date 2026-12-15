import { and, eq, gt, isNull } from 'drizzle-orm';
import type { GuestProfileDto, GuestProfileUpdate } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { generateSessionToken, hashSessionToken } from './crypto.js';
import { guestEmailTokens, guestSessions } from './schema.js';

export type GuestSessionRecord = typeof guestSessions.$inferSelect;

export function normalizeGuestEmail(email?: string | null): string | null {
  const clean = email?.trim().toLowerCase() || '';
  return clean.length > 0 ? clean : null;
}

export function toGuestProfileDto(session: GuestSessionRecord): GuestProfileDto {
  const email = normalizeGuestEmail(session.customerEmail);
  const verified = Boolean(
    session.emailVerifiedAt && email && normalizeGuestEmail(session.verifiedEmail) === email,
  );
  return {
    id: session.id,
    customerName: session.customerName ?? null,
    customerEmail: email,
    customerPhone: session.customerPhone ?? null,
    emailVerified: verified,
    emailVerifiedAt: verified ? session.emailVerifiedAt!.toISOString() : null,
    expiresAt: session.expiresAt.toISOString(),
  };
}

export async function createGuestSession(
  db: DbExecutor,
  input: {
    expiresAt: Date;
    customerName?: string | null;
    customerEmail?: string | null;
    customerPhone?: string | null;
    verifiedEmail?: string | null;
    emailVerifiedAt?: Date | null;
  },
): Promise<{ session: GuestSessionRecord; sessionToken: string }> {
  const sessionToken = generateSessionToken();
  const normalizedEmail = normalizeGuestEmail(input.customerEmail);
  const [session] = await db
    .insert(guestSessions)
    .values({
      sessionTokenHash: hashSessionToken(sessionToken),
      customerName: input.customerName?.trim() || null,
      customerEmail: normalizedEmail,
      customerPhone: input.customerPhone?.trim() || null,
      verifiedEmail: input.verifiedEmail ?? null,
      emailVerifiedAt: input.emailVerifiedAt ?? null,
      expiresAt: input.expiresAt,
    })
    .returning();

  if (!session) throw new Error('Failed to create guest session');
  return { session, sessionToken };
}

export async function findValidGuestSessionByToken(
  db: DbExecutor,
  sessionToken: string,
  now = new Date(),
): Promise<GuestSessionRecord | null> {
  if (!sessionToken || sessionToken.trim().length === 0) return null;
  const [session] = await db
    .select()
    .from(guestSessions)
    .where(
      and(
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

  const oldEmail = normalizeGuestEmail(session.customerEmail);
  const emailMatchesVerified =
    Boolean(nextEmail) && normalizeGuestEmail(session.verifiedEmail) === nextEmail;

  if (oldEmail !== nextEmail) {
    await db
      .update(guestEmailTokens)
      .set({ usedAt: new Date() })
      .where(and(eq(guestEmailTokens.guestSessionId, session.id), isNull(guestEmailTokens.usedAt)));
  }

  const [updated] = await db
    .update(guestSessions)
    .set({
      customerName: nextName,
      customerEmail: nextEmail,
      customerPhone: nextPhone,
      verifiedEmail: emailMatchesVerified ? session.verifiedEmail : null,
      emailVerifiedAt: emailMatchesVerified ? session.emailVerifiedAt : null,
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
  },
  expiresAt: Date,
): Promise<GuestSessionRecord> {
  const submittedEmail = normalizeGuestEmail(input.customerEmail);
  const currentVerified = normalizeGuestEmail(session.verifiedEmail);
  const keepVerified =
    !submittedEmail || (currentVerified !== null && submittedEmail === currentVerified);

  const [updated] = await db
    .update(guestSessions)
    .set({
      customerName: input.customerName.trim() || session.customerName,
      customerEmail: submittedEmail ?? session.customerEmail,
      customerPhone: input.customerPhone?.trim() || session.customerPhone,
      verifiedEmail: keepVerified ? session.verifiedEmail : null,
      emailVerifiedAt: keepVerified ? session.emailVerifiedAt : null,
      expiresAt,
      updatedAt: new Date(),
    })
    .where(eq(guestSessions.id, session.id))
    .returning();

  return updated ?? session;
}
