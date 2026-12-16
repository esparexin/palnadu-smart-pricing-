import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseServerConfig } from '@palnadu/server-config';
import { eq } from 'drizzle-orm';
import { createDatabase, type DatabaseClient } from './client.js';
import {
  createGuestSession,
  DEFAULT_SHOP_ID,
  findGuestQuotationById,
  findValidGuestSessionByToken,
  listGuestQuotations,
  renderQuotationPdf,
  submitQuotationEnquiry,
  updateGuestQuotationEmail,
  updateQuotationStatus,
} from './index.js';
import { products, quotationRequests } from './schema.js';

const TEST_DB_URL = process.env.TEST_DATABASE_URL || '';

describe.skipIf(!TEST_DB_URL)('Guest Quotations PostgreSQL Integration', () => {
  let database: DatabaseClient;
  let productId: string;
  const createdProductIds: string[] = [];
  const createdQuotationIds: string[] = [];

  beforeAll(async () => {
    database = createDatabase(parseServerConfig({ DATABASE_URL: TEST_DB_URL }));
    const [prod] = await database.db
      .insert(products)
      .values({
        name: `Guest Quote Cam ${randomUUID().slice(0, 6)}`,
        slug: `guest-cam-${randomUUID().slice(0, 8)}`,
        status: 'published',
        unit: 'piece',
        mrpPaise: 650000,
        offerPricePaise: 520000,
        discountType: 'none',
        discountValue: 0,
      })
      .returning();
    productId = prod.id;
    createdProductIds.push(productId);
  });

  afterAll(async () => {
    for (const qid of createdQuotationIds) {
      await database.db
        .delete(quotationRequests)
        .where(eq(quotationRequests.id, qid))
        .catch(() => {});
    }
    for (const pid of createdProductIds) {
      await database.db
        .delete(products)
        .where(eq(products.id, pid))
        .catch(() => {});
    }
    await database.close();
  });

  it('supports Guest Profile, optional contact email update, admin issuance, PDF export, expired sessions, and cross-guest isolation', async () => {
    const future = new Date(Date.now() + 86_400_000);
    const { session: guestA, sessionToken: tokenA } = await createGuestSession(
      database.db,
      DEFAULT_SHOP_ID,
      {
        expiresAt: future,
        customerName: 'Guest Alpha',
        customerEmail: 'wrong-typo@example.com',
      },
    );
    const { session: guestB } = await createGuestSession(database.db, DEFAULT_SHOP_ID, {
      expiresAt: future,
      customerName: 'Guest Beta',
      customerEmail: 'wrong-typo@example.com',
    });

    // Customer submits enquiry without email verification/login dependency
    const { quotation: created } = await submitQuotationEnquiry(
      database.db,
      DEFAULT_SHOP_ID,
      {
        customerName: 'Guest Alpha',
        customerEmail: null,
        items: [{ productId, quantity: 2 }],
      },
      { guestSessionId: guestA.id },
    );
    createdQuotationIds.push(created.id);

    // Submitted request is immediately visible to Guest A (with null issuedDocument / hidden prices)
    const listA1 = await listGuestQuotations(database.db, DEFAULT_SHOP_ID, guestA);
    expect(listA1).toHaveLength(1);
    expect(listA1[0]?.status).toBe('submitted');
    expect(listA1[0]?.customerEmail).toBeNull();
    expect(listA1[0]?.issuedDocument).toBeNull();

    // Cross-guest isolation: Guest B sees zero quotations from Guest A
    const listB = await listGuestQuotations(database.db, DEFAULT_SHOP_ID, guestB);
    expect(listB).toHaveLength(0);
    expect(
      await findGuestQuotationById(database.db, DEFAULT_SHOP_ID, guestB, created.id),
    ).toBeNull();

    // Optional contact email update inside Guest Profile without creating another quotation
    const updatedContact = await updateGuestQuotationEmail(
      database.db,
      DEFAULT_SHOP_ID,
      guestA,
      created.id,
      'alpha-desk@example.com',
    );
    expect(updatedContact?.customerEmail).toBe('alpha-desk@example.com');
    expect((await listGuestQuotations(database.db, DEFAULT_SHOP_ID, guestA)).length).toBe(1);

    // Admin issues quotation -> PDF and issued document snapshot become available in Guest Profile
    await updateQuotationStatus(database.db, DEFAULT_SHOP_ID, created.id, 'issued');
    const refreshedSessionA = (await findValidGuestSessionByToken(
      database.db,
      DEFAULT_SHOP_ID,
      tokenA,
    ))!;
    const afterIssue = await findGuestQuotationById(
      database.db,
      DEFAULT_SHOP_ID,
      refreshedSessionA,
      created.id,
    );
    expect(afterIssue?.status).toBe('issued');
    expect(afterIssue?.issuedDocument?.grandTotalPaise).toBe(1040000);
    expect(renderQuotationPdf(afterIssue!.issuedDocument!).toString('utf8')).toContain(
      created.referenceNumber,
    );

    // Expired guest session returns null
    const expired = await createGuestSession(database.db, DEFAULT_SHOP_ID, {
      expiresAt: new Date(Date.now() - 1000),
    });
    expect(
      await findValidGuestSessionByToken(database.db, DEFAULT_SHOP_ID, expired.sessionToken),
    ).toBeNull();
  });
});
