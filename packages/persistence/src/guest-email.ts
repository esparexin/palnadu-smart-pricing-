import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import type { EmailDeliveryStatus, GuestTokenConsumeResponse } from '@palnadu/contracts';
import type { ServerConfig } from '@palnadu/server-config';
import type { DbExecutor } from './client.js';
import { generateSessionToken, hashSessionToken } from './crypto.js';
import { buildVerifyEmailTemplate, sendMsg91Email } from './email-msg91.js';
import {
  createGuestSession,
  normalizeGuestEmail,
  toGuestProfileDto,
  type GuestSessionRecord,
} from './guest-sessions.js';
import { guestEmailTokens, guestSessions, quotationRequests } from './schema.js';

const TOKEN_TTL_HOURS = 24;

export type GuestEmailTokenPurpose = 'verify_email' | 'recover_access' | 'quotation_access';

export async function issueGuestEmailToken(
  db: DbExecutor,
  input: {
    purpose: GuestEmailTokenPurpose;
    email: string;
    guestSessionId?: string | null;
    quotationId?: string | null;
    ttlHours?: number;
  },
): Promise<{ token: string; expiresAt: Date }> {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + (input.ttlHours ?? TOKEN_TTL_HOURS) * 3600 * 1000);
  await db.insert(guestEmailTokens).values({
    tokenHash: hashSessionToken(token),
    purpose: input.purpose,
    email: input.email.trim().toLowerCase(),
    guestSessionId: input.guestSessionId ?? null,
    quotationId: input.quotationId ?? null,
    expiresAt,
  });
  return { token, expiresAt };
}

export async function requestGuestEmailVerification(
  db: DbExecutor,
  session: GuestSessionRecord,
  options: {
    emailConfig: ServerConfig['email'];
    publicAppUrl: string;
    quotationId?: string;
    fetchFn?: typeof fetch;
  },
): Promise<{ accepted: true; emailDeliveryStatus: EmailDeliveryStatus; message: string }> {
  let targetEmail = normalizeGuestEmail(session.customerEmail);
  let targetQuotationId: string | null = null;

  if (options.quotationId) {
    const [quote] = await db
      .select()
      .from(quotationRequests)
      .where(
        and(
          eq(quotationRequests.id, options.quotationId),
          eq(quotationRequests.guestSessionId, session.id),
        ),
      )
      .limit(1);
    if (quote) {
      targetEmail = normalizeGuestEmail(quote.customerEmail);
      targetQuotationId = quote.id;
    }
  }

  if (!targetEmail) {
    return {
      accepted: true,
      emailDeliveryStatus: 'not_applicable',
      message: 'Add an email address to your Guest Profile before verifying.',
    };
  }

  await db
    .update(guestEmailTokens)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(guestEmailTokens.guestSessionId, session.id),
        eq(guestEmailTokens.purpose, 'verify_email'),
        isNull(guestEmailTokens.usedAt),
      ),
    );

  const { token } = await issueGuestEmailToken(db, {
    purpose: 'verify_email',
    email: targetEmail,
    guestSessionId: session.id,
    quotationId: targetQuotationId,
  });

  const url = `${options.publicAppUrl}/quotations?token=${encodeURIComponent(token)}`;
  const tpl = buildVerifyEmailTemplate(url, session.customerName);
  const res = await sendMsg91Email(
    options.emailConfig,
    { toEmail: targetEmail, toName: session.customerName, subject: tpl.subject, html: tpl.html },
    options.fetchFn,
  );

  const status: EmailDeliveryStatus = res.ok ? 'sent' : res.skipped ? 'not_applicable' : 'failed';
  return {
    accepted: true,
    emailDeliveryStatus: status,
    message: res.ok
      ? `Verification email sent to ${targetEmail}.`
      : res.skipped
        ? 'Email service is disabled; your quotation remains available in this browser.'
        : 'Verification email could not be sent right now; your quotation remains available here.',
  };
}

export async function consumeGuestEmailToken(
  db: DbExecutor,
  rawToken: string,
  options: {
    currentSession?: GuestSessionRecord | null;
    guestSessionTtlDays: number;
  },
): Promise<{ result: GuestTokenConsumeResponse; newSessionToken?: string } | null> {
  const now = new Date();
  const [consumed] = await db
    .update(guestEmailTokens)
    .set({ usedAt: now })
    .where(
      and(
        eq(guestEmailTokens.tokenHash, hashSessionToken(rawToken.trim())),
        isNull(guestEmailTokens.usedAt),
        gt(guestEmailTokens.expiresAt, now),
      ),
    )
    .returning();

  if (!consumed) return null;

  const email = consumed.email.trim().toLowerCase();
  const targetSessionId =
    consumed.purpose === 'verify_email'
      ? consumed.guestSessionId
      : (options.currentSession?.id ?? null);

  if (consumed.purpose === 'verify_email' && consumed.guestSessionId) {
    await db
      .update(quotationRequests)
      .set({ emailVerifiedAt: now, updatedAt: now })
      .where(
        and(
          eq(quotationRequests.guestSessionId, consumed.guestSessionId),
          sql`lower(btrim(${quotationRequests.customerEmail})) = ${email}`,
        ),
      );
  }

  let activeSession: GuestSessionRecord | undefined;
  let newSessionToken: string | undefined;

  if (targetSessionId) {
    const [updated] = await db
      .update(guestSessions)
      .set({
        customerEmail: email,
        verifiedEmail: email,
        emailVerifiedAt: now,
        updatedAt: now,
      })
      .where(eq(guestSessions.id, targetSessionId))
      .returning();
    activeSession = updated;
  }

  if (!activeSession) {
    const expiresAt = new Date(now.getTime() + options.guestSessionTtlDays * 86_400 * 1000);
    const created = await createGuestSession(db, {
      expiresAt,
      customerEmail: email,
      verifiedEmail: email,
      emailVerifiedAt: now,
    });
    activeSession = created.session;
    newSessionToken = created.sessionToken;
  }

  return {
    result: {
      purpose: consumed.purpose as GuestEmailTokenPurpose,
      email,
      quotationId: consumed.quotationId ?? null,
      profile: toGuestProfileDto(activeSession),
    },
    newSessionToken,
  };
}
