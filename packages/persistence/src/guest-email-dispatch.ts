import { and, eq, isNotNull, sql } from 'drizzle-orm';
import type { EmailDeliveryStatus } from '@palnadu/contracts';
import type { ServerConfig } from '@palnadu/server-config';
import type { DbExecutor } from './client.js';
import {
  buildIssuedQuotationEmailTemplate,
  buildRecoveryEmailTemplate,
  sendMsg91Email,
} from './email-msg91.js';
import { issueGuestEmailToken } from './guest-email.js';
import { normalizeGuestEmail } from './guest-sessions.js';
import { guestSessions, quotationRequests } from './schema.js';

export async function requestGuestAccessRecovery(
  db: DbExecutor,
  rawEmail: string,
  options: {
    emailConfig: ServerConfig['email'];
    publicAppUrl: string;
    fetchFn?: typeof fetch;
  },
): Promise<{ accepted: true; emailDeliveryStatus: EmailDeliveryStatus; message: string }> {
  const email = normalizeGuestEmail(rawEmail);
  const genericMsg =
    'If this verified email has quotations on file, an expiring access link has been sent.';
  if (!email) {
    return { accepted: true, emailDeliveryStatus: 'not_applicable', message: genericMsg };
  }

  const [verifiedQuote] = await db
    .select({ id: quotationRequests.id })
    .from(quotationRequests)
    .where(
      and(
        isNotNull(quotationRequests.emailVerifiedAt),
        sql`lower(btrim(${quotationRequests.customerEmail})) = ${email}`,
      ),
    )
    .limit(1);

  const [verifiedSession] = verifiedQuote
    ? [verifiedQuote]
    : await db
        .select({ id: guestSessions.id })
        .from(guestSessions)
        .where(
          and(
            isNotNull(guestSessions.emailVerifiedAt),
            sql`lower(btrim(${guestSessions.verifiedEmail})) = ${email}`,
          ),
        )
        .limit(1);

  if (!verifiedSession) {
    return { accepted: true, emailDeliveryStatus: 'not_applicable', message: genericMsg };
  }

  const { token } = await issueGuestEmailToken(db, { purpose: 'recover_access', email });
  const url = `${options.publicAppUrl}/quotations?token=${encodeURIComponent(token)}`;
  const tpl = buildRecoveryEmailTemplate(url);
  const res = await sendMsg91Email(
    options.emailConfig,
    { toEmail: email, subject: tpl.subject, html: tpl.html },
    options.fetchFn,
  );

  return {
    accepted: true,
    emailDeliveryStatus: res.ok ? 'sent' : res.skipped ? 'not_applicable' : 'failed',
    message: genericMsg,
  };
}

export async function dispatchIssuedQuotationEmail(
  db: DbExecutor,
  quotationId: string,
  options: {
    emailConfig: ServerConfig['email'];
    publicAppUrl: string;
    fetchFn?: typeof fetch;
  },
): Promise<{ sent: boolean; emailDeliveryStatus: EmailDeliveryStatus; error?: string }> {
  const [quotation] = await db
    .select()
    .from(quotationRequests)
    .where(eq(quotationRequests.id, quotationId))
    .limit(1);

  if (!quotation || quotation.status !== 'issued') {
    return { sent: false, emailDeliveryStatus: 'not_applicable' };
  }

  const email = normalizeGuestEmail(quotation.customerEmail);
  if (!email || !quotation.emailVerifiedAt) {
    return { sent: false, emailDeliveryStatus: 'not_applicable' };
  }
  if (quotation.emailDeliveryStatus === 'sent') {
    return { sent: true, emailDeliveryStatus: 'sent' };
  }
  if (!options.emailConfig.enabled) {
    return { sent: false, emailDeliveryStatus: 'not_applicable' };
  }

  const { token } = await issueGuestEmailToken(db, {
    purpose: 'quotation_access',
    email,
    guestSessionId: quotation.guestSessionId,
    quotationId: quotation.id,
  });

  const url = `${options.publicAppUrl}/quotations?token=${encodeURIComponent(token)}`;
  const tpl = buildIssuedQuotationEmailTemplate(
    quotation.referenceNumber,
    url,
    quotation.customerName,
  );
  const res = await sendMsg91Email(
    options.emailConfig,
    { toEmail: email, toName: quotation.customerName, subject: tpl.subject, html: tpl.html },
    options.fetchFn,
  );

  const nextStatus: EmailDeliveryStatus = res.ok
    ? 'sent'
    : res.skipped
      ? 'not_applicable'
      : 'failed';
  await db
    .update(quotationRequests)
    .set({
      emailDeliveryStatus: nextStatus,
      emailDeliveryError: res.ok ? null : (res.error ?? null),
      emailDeliveryAttempts: quotation.emailDeliveryAttempts + 1,
      lastEmailAttemptAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(quotationRequests.id, quotation.id));

  return { sent: res.ok, emailDeliveryStatus: nextStatus, error: res.error };
}
