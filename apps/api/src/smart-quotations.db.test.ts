import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_VERSIONS } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import {
  assignShopMembership,
  createDatabase,
  migrate,
  provisionAdminUser,
  type DatabaseClient,
} from '@palnadu/persistence';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is required for PostgreSQL Smart Quotation tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-smart-quote-test-secret-min-32-characters-long',
  WHATSAPP_AUTO_DISPATCH_ENABLED: 'false',
});

describe('Smart Quotation Workflow: Unlisted Requests, Partial Auto-Issue & Revisions (PostgreSQL)', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  let shopId: string;
  let shopSlug: string;
  let ownerCookie: string;
  let productId: string;

  function adminReq(method: 'GET' | 'POST' | 'PATCH', url: string, payload?: unknown) {
    return server.inject({
      method,
      url,
      headers: {
        cookie: ownerCookie,
        origin: 'http://localhost',
        'x-shop-id': shopId,
      },
      ...(payload !== undefined ? { payload: payload as Record<string, unknown> } : {}),
    });
  }

  beforeAll(async () => {
    database = createDatabase(config);
    const __dirname = dirname(fileURLToPath(import.meta.url));
    await migrate(database.db, {
      migrationsFolder: resolve(__dirname, '../../../packages/persistence/drizzle'),
    });
    server = await buildServer({ config, database });

    const password = 'TestPassword123!';
    const superUser = await provisionAdminUser(database.db, {
      email: `sq-super-${randomUUID().slice(0, 6)}@test.dev`,
      name: 'Super User',
      password,
      permissions: ['super_admin:manage', 'shops:manage'],
    });
    const superLogin = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      payload: { email: superUser.email, password },
    });
    const superCookie = `${SESSION_COOKIE_NAME}=${superLogin.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!.value}`;

    shopSlug = `sq-shop-${randomUUID().slice(0, 6)}`;
    const shopRes = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/shops',
      headers: { cookie: superCookie, origin: 'http://localhost' },
      payload: {
        name: `Smart Shop ${shopSlug}`,
        slug: shopSlug,
        autoIssueQuotations: true,
        responseTimeframe: 'Within 2 business hours',
        acceptTerms: true,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      },
    });
    shopId = shopRes.json().id;

    const owner = await provisionAdminUser(database.db, {
      email: `sq-owner-${randomUUID().slice(0, 6)}@test.dev`,
      name: 'Shop Owner',
      password,
      permissions: ['catalogue:manage', 'catalogue:read', 'quotations:manage', 'quotations:read'],
    });
    await assignShopMembership(database.db, { shopId, userId: owner.id, role: 'owner' });
    const ownerLogin = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      payload: { email: owner.email, password },
    });
    ownerCookie = `${SESSION_COOKIE_NAME}=${ownerLogin.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!.value}`;

    const prodRes = await adminReq('POST', '/api/v1/admin/products', {
      name: '4MP Dome Camera',
      slug: `cam-${shopSlug}`,
      unit: 'pc',
      mrpPaise: 500000,
      offerPricePaise: 400000,
      status: 'published',
      images: [
        { url: 'https://example.com/1.jpg', altText: '1', sortOrder: 0, isPrimary: true },
        { url: 'https://example.com/2.jpg', altText: '2', sortOrder: 1, isPrimary: false },
      ],
    });
    productId = prodRes.json().id;
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('auto-issues priced catalogue items while keeping unlisted requests Price Awaited and preserving immutable revisions', async () => {
    const enquiryRes = await server.inject({
      method: 'POST',
      url: `/api/v1/public/enquiries?shopSlug=${shopSlug}`,
      headers: { origin: 'http://localhost' },
      payload: {
        customerName: 'Asha Enterprise',
        items: [
          { itemType: 'catalogue', productId, quantity: 2 },
          {
            itemType: 'unlisted',
            productName: '16CH PoE Switch Custom',
            variantModel: 'SW-16-POE',
            unit: 'unit',
            requestedSpecs: '250W PoE budget',
            quantity: 1,
          },
          {
            itemType: 'unlisted',
            productName: 'Discontinued Mounting Bracket',
            unit: 'pc',
            quantity: 3,
          },
        ],
      },
    });
    expect(enquiryRes.statusCode).toBe(201);
    const created = enquiryRes.json();
    expect(created.status).toBe('issued');
    expect(created.expectedResponseText).toBe('Within 2 business hours');

    const guestCookie = enquiryRes.cookies.map((c) => `${c.name}=${c.value}`).join('; ');

    const guestList = await server.inject({
      method: 'GET',
      url: `/api/v1/public/guest/quotations?shopSlug=${shopSlug}`,
      headers: { cookie: guestCookie },
    });
    expect(guestList.statusCode).toBe(200);
    const guestQuote = guestList.json().quotations[0];
    expect(guestQuote.revisionNumber).toBe(1);
    expect(guestQuote.issuedDocument.grandTotalPaise).toBe(800000);
    expect(guestQuote.requestedItems).toHaveLength(3);

    const guestPdf = await server.inject({
      method: 'GET',
      url: `/api/v1/public/guest/quotations/${created.id}/pdf?shopSlug=${shopSlug}`,
      headers: { cookie: guestCookie },
    });
    expect(guestPdf.statusCode).toBe(200);
    expect(guestPdf.body).toContain('Price Awaited');

    const adminDetail = (await adminReq('GET', `/api/v1/admin/quotations/${created.id}`)).json();
    const quotedItem = adminDetail.items.find(
      (i: { pricingStatus: string }) => i.pricingStatus === 'quoted',
    );
    const unlistedPoe = adminDetail.items.find((i: { productName: string }) =>
      i.productName.includes('PoE'),
    );
    const unlistedBracket = adminDetail.items.find((i: { productName: string }) =>
      i.productName.includes('Bracket'),
    );

    // Immutability check: previously quoted item cannot be overwritten
    const immutableAttempt = await adminReq(
      'PATCH',
      `/api/v1/admin/quotations/${created.id}/items`,
      {
        items: [{ itemId: quotedItem.id, action: 'quote', offerPricePaise: 999900 }],
      },
    );
    expect(immutableAttempt.statusCode).toBe(409);
    expect(immutableAttempt.json().error.code).toBe('QUOTED_PRICE_IMMUTABLE');

    // Confirm one unlisted price + mark one Not Available -> creates revision #2 under same ref
    const resolveRes = await adminReq('PATCH', `/api/v1/admin/quotations/${created.id}/items`, {
      items: [
        { itemId: unlistedPoe.id, action: 'quote', mrpPaise: 900000, offerPricePaise: 750000 },
        { itemId: unlistedBracket.id, action: 'not_available' },
      ],
    });
    expect(resolveRes.statusCode).toBe(200);
    const updated = resolveRes.json();
    expect(updated.referenceNumber).toBe(created.referenceNumber);
    expect(updated.revisionNumber).toBe(2);
    expect(updated.grandTotalPaise).toBe(800000 + 750000);
    expect(updated.revisions).toHaveLength(2);
    expect(updated.revisions[0].grandTotalPaise).toBe(800000);
    expect(updated.revisions[1].grandTotalPaise).toBe(1550000);

    const updatedPdf = await server.inject({
      method: 'GET',
      url: `/api/v1/public/guest/quotations/${created.id}/pdf?shopSlug=${shopSlug}`,
      headers: { cookie: guestCookie },
    });
    expect(updatedPdf.body).toContain('Not Available \\(Excluded\\)');
    expect(updatedPdf.body).toContain('Rev: #2');
  });
});
