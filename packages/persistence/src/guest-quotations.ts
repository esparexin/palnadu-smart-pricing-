import { and, desc, eq, inArray, isNotNull, isNull, or, sql } from 'drizzle-orm';
import type {
  EmailDeliveryStatus,
  GuestQuotationDetail,
  QuotationStatus,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { normalizeGuestEmail, type GuestSessionRecord } from './guest-sessions.js';
import { toQuotationDetail } from './quotation-queries.js';
import { guestEmailTokens, quotationItems, quotationRequests } from './schema.js';

export function isQuotationIssued(status: string): boolean {
  return status === 'issued' || status === 'delivered';
}

function guestOwnershipCondition(session: GuestSessionRecord) {
  const verifiedEmail =
    session.emailVerifiedAt && normalizeGuestEmail(session.verifiedEmail)
      ? normalizeGuestEmail(session.verifiedEmail)
      : null;

  if (!verifiedEmail) {
    return eq(quotationRequests.guestSessionId, session.id);
  }

  return or(
    eq(quotationRequests.guestSessionId, session.id),
    and(
      isNotNull(quotationRequests.emailVerifiedAt),
      sql`lower(btrim(${quotationRequests.customerEmail})) = ${verifiedEmail}`,
    ),
  )!;
}

export function toGuestQuotationDetail(
  quotation: typeof quotationRequests.$inferSelect,
  itemRows: (typeof quotationItems.$inferSelect)[],
): GuestQuotationDetail {
  const issued = isQuotationIssued(quotation.status);
  return {
    id: quotation.id,
    referenceNumber: quotation.referenceNumber,
    customerName: quotation.customerName,
    customerEmail: normalizeGuestEmail(quotation.customerEmail),
    customerPhone: quotation.customerPhone ?? null,
    customerNotes: quotation.customerNotes ?? null,
    status: quotation.status as QuotationStatus,
    emailVerified: Boolean(quotation.emailVerifiedAt && quotation.customerEmail),
    emailDeliveryStatus: (quotation.emailDeliveryStatus ?? 'not_applicable') as EmailDeliveryStatus,
    emailDeliveryError: quotation.emailDeliveryError ?? null,
    requestedItems: itemRows.map((item) => ({
      id: item.id,
      productId: item.productId,
      productName: item.productName,
      productSlug: item.productSlug,
      variantId: item.variantId,
      variantModel: item.variantModel,
      sku: item.sku,
      unit: item.unit,
      quantity: item.quantity,
    })),
    issuedDocument: issued ? toQuotationDetail(quotation, itemRows) : null,
    createdAt: quotation.createdAt.toISOString(),
    updatedAt: quotation.updatedAt.toISOString(),
  };
}

export async function listGuestQuotations(
  db: DbExecutor,
  session: GuestSessionRecord,
): Promise<GuestQuotationDetail[]> {
  const rows = await db
    .select()
    .from(quotationRequests)
    .where(guestOwnershipCondition(session))
    .orderBy(desc(quotationRequests.createdAt));

  if (rows.length === 0) return [];

  const allItems = await db
    .select()
    .from(quotationItems)
    .where(
      inArray(
        quotationItems.quotationId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(quotationItems.createdAt);

  const byQuotation = new Map<string, (typeof quotationItems.$inferSelect)[]>();
  for (const item of allItems) {
    const list = byQuotation.get(item.quotationId);
    if (list) list.push(item);
    else byQuotation.set(item.quotationId, [item]);
  }

  return rows.map((row) => toGuestQuotationDetail(row, byQuotation.get(row.id) ?? []));
}

export async function findGuestQuotationById(
  db: DbExecutor,
  session: GuestSessionRecord,
  quotationId: string,
): Promise<GuestQuotationDetail | null> {
  const [row] = await db
    .select()
    .from(quotationRequests)
    .where(and(eq(quotationRequests.id, quotationId), guestOwnershipCondition(session)))
    .limit(1);

  if (!row) return null;

  const itemRows = await db
    .select()
    .from(quotationItems)
    .where(eq(quotationItems.quotationId, row.id))
    .orderBy(quotationItems.createdAt);

  return toGuestQuotationDetail(row, itemRows);
}

export async function updateGuestQuotationEmail(
  db: DbExecutor,
  session: GuestSessionRecord,
  quotationId: string,
  email: string,
): Promise<GuestQuotationDetail | null> {
  const normalized = normalizeGuestEmail(email);
  if (!normalized) return null;

  const [existing] = await db
    .select()
    .from(quotationRequests)
    .where(and(eq(quotationRequests.id, quotationId), guestOwnershipCondition(session)))
    .limit(1);

  if (!existing) return null;

  const matchesVerifiedSession =
    Boolean(session.emailVerifiedAt) && normalizeGuestEmail(session.verifiedEmail) === normalized;
  const oldEmail = normalizeGuestEmail(existing.customerEmail);
  const now = new Date();

  if (oldEmail && oldEmail !== normalized) {
    await db
      .update(guestEmailTokens)
      .set({ usedAt: now })
      .where(
        and(
          isNull(guestEmailTokens.usedAt),
          or(
            eq(guestEmailTokens.quotationId, existing.id),
            and(
              eq(guestEmailTokens.guestSessionId, session.id),
              eq(guestEmailTokens.purpose, 'verify_email'),
            ),
            and(
              eq(guestEmailTokens.purpose, 'recover_access'),
              sql`lower(btrim(${guestEmailTokens.email})) = ${oldEmail}`,
            ),
          ),
        ),
      );
  }

  const [updated] = await db
    .update(quotationRequests)
    .set({
      customerEmail: normalized,
      emailVerifiedAt: matchesVerifiedSession ? session.emailVerifiedAt : null,
      emailDeliveryStatus: 'not_applicable',
      emailDeliveryError: null,
      updatedAt: now,
    })
    .where(eq(quotationRequests.id, existing.id))
    .returning();

  const itemRows = await db
    .select()
    .from(quotationItems)
    .where(eq(quotationItems.quotationId, existing.id))
    .orderBy(quotationItems.createdAt);

  return toGuestQuotationDetail(updated ?? existing, itemRows);
}
