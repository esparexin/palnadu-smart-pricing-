import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { parseServerConfig } from '@palnadu/server-config';
import { createDatabase, type DatabaseClient } from './client.js';
import {
  consumeGuestEmailToken,
  createGuestSession,
  dispatchIssuedQuotationEmail,
  findGuestQuotationById,
  findValidGuestSessionByToken,
  listGuestQuotations,
  renderQuotationPdf,
  requestGuestAccessRecovery,
  requestGuestEmailVerification,
  submitQuotationEnquiry,
  updateGuestQuotationEmail,
  updateQuotationStatus,
} from './index.js';
import { products, quotationRequests } from './schema.js';
import { eq } from 'drizzle-orm';

const TEST_DB_URL = process.env.TEST_DATABASE_URL || '';

describe.skipIf(!TEST_DB_URL)('Guest Quotations & Email PostgreSQL Integration', () => {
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

  it('supports Guest Profile creation, email correction without duplication, verification, failed MSG91 resilience, recovery, and cross-guest isolation', async () => {
    const future = new Date(Date.now() + 86_400_000);
    const { session: guestA, sessionToken: tokenA } = await createGuestSession(database.db, {
      expiresAt: future,
      customerName: 'Guest Alpha',
      customerEmail: 'wrong-typo@example.com',
    });
    const { session: guestB } = await createGuestSession(database.db, {
      expiresAt: future,
      customerName: 'Guest Beta',
      customerEmail: 'wrong-typo@example.com',
    });

    // Submit enquiry with mistyped email under Guest A
    const { quotation: created } = await submitQuotationEnquiry(
      database.db,
      {
        customerName: 'Guest Alpha',
        customerEmail: 'wrong-typo@example.com',
        items: [{ productId, quantity: 2 }],
      },
      { guestSessionId: guestA.id, emailVerifiedAt: null },
    );
    createdQuotationIds.push(created.id);

    // Submitted request is immediately visible to Guest A (with null issuedDocument / hidden prices)
    const listA1 = await listGuestQuotations(database.db, guestA);
    expect(listA1).toHaveLength(1);
    expect(listA1[0]?.status).toBe('submitted');
    expect(listA1[0]?.issuedDocument).toBeNull();

    // Cross-guest isolation: Guest B even with identical unverified email sees zero quotations from Guest A
    const listB = await listGuestQuotations(database.db, guestB);
    expect(listB).toHaveLength(0);
    expect(await findGuestQuotationById(database.db, guestB, created.id)).toBeNull();

    // Recovery rejected silently for unverified email
    const unverifiedRecFetch = vi.fn();
    const unverifiedRec = await requestGuestAccessRecovery(database.db, 'wrong-typo@example.com', {
      emailConfig: {
        enabled: true,
        provider: 'msg91',
        authKey: 'k',
        fromEmail: 'q@example.com',
        fromName: 'Palnadu',
        endpoint: 'https://control.msg91.com/api/v5/email/send',
      },
      publicAppUrl: 'https://shop.example',
      fetchFn: unverifiedRecFetch as unknown as typeof fetch,
    });
    expect(unverifiedRec.emailDeliveryStatus).toBe('not_applicable');
    expect(unverifiedRecFetch).not.toHaveBeenCalled();

    // Send verification to old typo email first, then correct email -> obsolete token MUST be invalidated!
    let obsoleteToken = '';
    await requestGuestEmailVerification(database.db, guestA, {
      quotationId: created.id,
      emailConfig: {
        enabled: true,
        provider: 'msg91',
        authKey: 'k',
        fromEmail: 'q@example.com',
        fromName: 'Palnadu',
        endpoint: 'https://control.msg91.com/api/v5/email/send',
      },
      publicAppUrl: 'https://shop.example',
      fetchFn: (async (_u: unknown, init?: RequestInit) => {
        const m = String(JSON.parse(String(init?.body || '{}')).body?.data || '').match(
          /token=([^"&]+)/,
        );
        if (m?.[1]) obsoleteToken = decodeURIComponent(m[1]);
        return new Response('{}', { status: 200 });
      }) as unknown as typeof fetch,
    });
    expect(obsoleteToken.length).toBeGreaterThan(10);

    // Correct email inside Guest Profile without creating another quotation
    const corrected = await updateGuestQuotationEmail(
      database.db,
      guestA,
      created.id,
      'verified-alpha@example.com',
    );
    expect(corrected?.customerEmail).toBe('verified-alpha@example.com');
    expect((await listGuestQuotations(database.db, guestA)).length).toBe(1);
    // Obsolete token sent to the incorrect email address must now fail consumption
    expect(
      await consumeGuestEmailToken(database.db, obsoleteToken, { guestSessionTtlDays: 30 }),
    ).toBeNull();

    // Send verification email & capture token from mocked MSG91 call
    let capturedVerifyUrl = '';
    const verifyFetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body || '{}'));
      const html = String(parsed.body?.data || '');
      const m = html.match(/token=([^"&]+)/);
      if (m?.[1]) capturedVerifyUrl = decodeURIComponent(m[1]);
      return new Response('{}', { status: 200 });
    });

    await requestGuestEmailVerification(database.db, guestA, {
      quotationId: created.id,
      emailConfig: {
        enabled: true,
        provider: 'msg91',
        authKey: 'k',
        fromEmail: 'q@example.com',
        fromName: 'Palnadu',
        endpoint: 'https://control.msg91.com/api/v5/email/send',
      },
      publicAppUrl: 'https://shop.example',
      fetchFn: verifyFetch as unknown as typeof fetch,
    });
    expect(capturedVerifyUrl.length).toBeGreaterThan(10);

    const consumedVerify = await consumeGuestEmailToken(database.db, capturedVerifyUrl, {
      guestSessionTtlDays: 30,
    });
    expect(consumedVerify?.result.purpose).toBe('verify_email');
    expect(consumedVerify?.result.profile.emailVerified).toBe(true);
    // Single-use token replay must fail
    expect(
      await consumeGuestEmailToken(database.db, capturedVerifyUrl, { guestSessionTtlDays: 30 }),
    ).toBeNull();

    // Admin issues quotation -> MSG91 fails -> lifecycle remains 'issued', PDF still works in Guest Profile!
    await updateQuotationStatus(database.db, created.id, 'issued');
    const failedDispatch = await dispatchIssuedQuotationEmail(database.db, created.id, {
      emailConfig: parseServerConfig({
        DATABASE_URL: TEST_DB_URL,
        EMAIL_ENABLED: 'true',
        MSG91_AUTH_KEY: 'k',
        MSG91_EMAIL_FROM: 'q@example.com',
      }).email,
      publicAppUrl: 'https://shop.example',
      fetchFn: vi
        .fn()
        .mockResolvedValue(new Response('ERR', { status: 500 })) as unknown as typeof fetch,
    });
    expect(failedDispatch.emailDeliveryStatus).toBe('failed');

    const refreshedSessionA = (await findValidGuestSessionByToken(database.db, tokenA))!;
    const afterIssue = await findGuestQuotationById(database.db, refreshedSessionA, created.id);
    expect(afterIssue?.status).toBe('issued');
    expect(afterIssue?.emailDeliveryStatus).toBe('failed');
    expect(afterIssue?.issuedDocument?.grandTotalPaise).toBe(1040000);
    expect(renderQuotationPdf(afterIssue!.issuedDocument!).toString('utf8')).toContain(
      created.referenceNumber,
    );

    // Cross-device recovery succeeds for verified email and grants new guest session access
    let recoverToken = '';
    const recFetch = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const parsed = JSON.parse(String(init?.body || '{}'));
      const m = String(parsed.body?.data || '').match(/token=([^"&]+)/);
      if (m?.[1]) recoverToken = decodeURIComponent(m[1]);
      return new Response('{}', { status: 200 });
    });
    const recRes = await requestGuestAccessRecovery(database.db, 'verified-alpha@example.com', {
      emailConfig: {
        enabled: true,
        provider: 'msg91',
        authKey: 'k',
        fromEmail: 'q@example.com',
        fromName: 'Palnadu',
        endpoint: 'https://control.msg91.com/api/v5/email/send',
      },
      publicAppUrl: 'https://shop.example',
      fetchFn: recFetch as unknown as typeof fetch,
    });
    expect(recRes.emailDeliveryStatus).toBe('sent');
    const recovered = await consumeGuestEmailToken(database.db, recoverToken, {
      guestSessionTtlDays: 30,
    });
    expect(recovered?.newSessionToken).toBeTruthy();
    const recoveredSession = (await findValidGuestSessionByToken(
      database.db,
      recovered!.newSessionToken!,
    ))!;
    const recoveredQuotes = await listGuestQuotations(database.db, recoveredSession);
    expect(recoveredQuotes.map((q) => q.id)).toContain(created.id);

    // Expired guest session returns null
    const { token } = await (async () => {
      const expired = await createGuestSession(database.db, {
        expiresAt: new Date(Date.now() - 1000),
      });
      return { token: expired.sessionToken };
    })();
    expect(await findValidGuestSessionByToken(database.db, token)).toBeNull();
  });
});
