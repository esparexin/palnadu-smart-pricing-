import { and, eq, ne } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { quotationRequests } from './quotation.schema.js';
import { whatsappMessages, whatsappOptOuts } from './whatsapp.schema.js';

const OPT_OUT_KEYWORDS = ['STOP', 'UNSUBSCRIBE', 'OPTOUT', 'CANCEL', 'QUIT'];
const OPT_IN_KEYWORDS = ['START', 'UNSTOP'];

export interface InboundMessageInput {
  wamid: string;
  fromNumber: string;
  toNumber: string;
  messageType: string;
  text?: string;
  rawPayload?: unknown;
}

export async function handleWhatsAppInboundMessage(
  db: DbExecutor,
  msg: InboundMessageInput,
): Promise<{ status: 'duplicate' | 'opt_out' | 'opt_in' | 'received'; wamid: string }> {
  // Idempotency check: duplicate event protection
  const [existing] = await db
    .select({ id: whatsappMessages.id })
    .from(whatsappMessages)
    .where(eq(whatsappMessages.wamid, msg.wamid));

  if (existing) {
    return { status: 'duplicate', wamid: msg.wamid };
  }

  const cleanText = (msg.text || '').trim().toUpperCase();
  let contentSummary = msg.text || `[${msg.messageType} message]`;
  let resultStatus: 'opt_out' | 'opt_in' | 'received' = 'received';

  if (OPT_OUT_KEYWORDS.includes(cleanText)) {
    // Record opt-out consent withdrawal
    await db
      .insert(whatsappOptOuts)
      .values({
        phoneNumber: msg.fromNumber,
        reason: `Opted out via keyword '${cleanText}'`,
      })
      .onConflictDoNothing();

    contentSummary = `Customer opted out (keyword: ${cleanText})`;
    resultStatus = 'opt_out';
  } else if (OPT_IN_KEYWORDS.includes(cleanText)) {
    // Re-enable opt-in
    await db.delete(whatsappOptOuts).where(eq(whatsappOptOuts.phoneNumber, msg.fromNumber));

    contentSummary = `Customer opted in (keyword: ${cleanText})`;
    resultStatus = 'opt_in';
  }

  await db.insert(whatsappMessages).values({
    wamid: msg.wamid,
    direction: 'inbound',
    fromNumber: msg.fromNumber,
    toNumber: msg.toNumber,
    messageType: msg.messageType,
    contentSummary,
    rawPayload: msg.rawPayload as Record<string, unknown>,
    status: 'received',
  });

  return { status: resultStatus, wamid: msg.wamid };
}

const MESSAGE_STATUS_RANK: Record<string, number> = {
  queued: 0,
  sent: 1,
  delivered: 2,
  read: 3,
};

function canAdvanceMessageStatus(current: string, next: string): boolean {
  if (current === next) return false;
  if (current === 'read' || current === 'delivered') {
    return next === 'read' && current === 'delivered';
  }
  const curRank = MESSAGE_STATUS_RANK[current];
  const nextRank = MESSAGE_STATUS_RANK[next];
  if (curRank !== undefined && nextRank !== undefined) {
    return nextRank > curRank;
  }
  return true;
}

function mapQuotationDeliveryStatus(status: string): 'delivered' | 'failed' | 'sent' | null {
  if (status === 'delivered' || status === 'read') return 'delivered';
  if (status === 'failed') return 'failed';
  if (status === 'sent') return 'sent';
  return null;
}

async function syncQuotationDeliveryStatus(
  db: DbExecutor,
  quotationId: string,
  status: string,
  errorMessage?: string,
): Promise<void> {
  const qDeliveryStatus = mapQuotationDeliveryStatus(status);
  if (!qDeliveryStatus) return;
  const condition =
    qDeliveryStatus === 'delivered'
      ? eq(quotationRequests.id, quotationId)
      : and(
          eq(quotationRequests.id, quotationId),
          ne(quotationRequests.deliveryStatus, 'delivered'),
        );
  await db
    .update(quotationRequests)
    .set({
      deliveryStatus: qDeliveryStatus,
      deliveryError: errorMessage || null,
      lastDeliveryAttemptAt: new Date(),
    })
    .where(condition);
}

export async function handleWhatsAppStatusUpdate(
  db: DbExecutor,
  update: {
    wamid: string;
    status: string;
    errorMessage?: string;
  },
): Promise<boolean> {
  const existingRows = await db
    .select({ status: whatsappMessages.status, quotationId: whatsappMessages.quotationId })
    .from(whatsappMessages)
    .where(eq(whatsappMessages.wamid, update.wamid));

  const existing = Array.isArray(existingRows) ? existingRows[0] : undefined;
  if (existing && !canAdvanceMessageStatus(existing.status, update.status)) {
    return true;
  }

  const query = db
    .update(whatsappMessages)
    .set({
      status: update.status,
      errorMessage: update.errorMessage || null,
    })
    .where(eq(whatsappMessages.wamid, update.wamid));

  let quotationId: string | null = existing?.quotationId ?? null;
  if (
    query &&
    'returning' in query &&
    typeof (query as unknown as { returning: unknown }).returning === 'function'
  ) {
    const rows = await (
      query as unknown as {
        returning: (cols: unknown) => Promise<Array<{ quotationId: string | null }>>;
      }
    ).returning({ quotationId: whatsappMessages.quotationId });
    quotationId = rows[0]?.quotationId ?? quotationId;
  } else {
    await query;
  }

  if (quotationId) {
    await syncQuotationDeliveryStatus(db, quotationId, update.status, update.errorMessage);
  }

  return true;
}

export async function recordOutboundMessage(
  db: DbExecutor,
  msg: {
    wamid: string;
    fromNumber: string;
    toNumber: string;
    messageType: string;
    contentSummary: string;
    rawPayload?: unknown;
    status?: string;
    errorMessage?: string;
    quotationId?: string | null;
  },
) {
  const [created] = await db
    .insert(whatsappMessages)
    .values({
      wamid: msg.wamid,
      direction: 'outbound',
      fromNumber: msg.fromNumber,
      toNumber: msg.toNumber,
      messageType: msg.messageType,
      contentSummary: msg.contentSummary,
      rawPayload: msg.rawPayload as Record<string, unknown>,
      status: msg.status || 'sent',
      errorMessage: msg.errorMessage || null,
      quotationId: msg.quotationId || null,
    })
    .returning();

  return created;
}
