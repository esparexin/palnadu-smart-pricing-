import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_VERSIONS } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import {
  createDatabase,
  createProduct,
  migrate,
  provisionAdminUser,
  type DatabaseClient,
} from '@palnadu/persistence';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is required for PostgreSQL quotation isolation tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-tenant-quotations-secret-at-least-32-chars',
  WHATSAPP_AUTO_DISPATCH_ENABLED: 'false',
});

describe('Multi-Shop Tenant Isolation — Quotations, Settings & Guest Sessions', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  let shopAId: string;
  let shopBId: string;
  let shopASlug: string;
  let shopBSlug: string;
  let ownerACookie: string;
  let ownerBCookie: string;
  let prodAId: string;
  let prodBId: string;

  async function loginOwner(email: string, slug: string) {
    const password = 'TestPassword123!';
    await provisionAdminUser(database.db, {
      email,
      name: email,
      password,
      permissions: [
        'catalogue:manage',
        'quotations:read',
        'quotations:manage',
        'settings:manage',
        'shop:manage',
      ],
    });
    const loginRes = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      headers: { host: 'localhost:3001' },
      payload: { email, password },
    });
    const cookie = `${SESSION_COOKIE_NAME}=${loginRes.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!.value}`;
    const shopRes = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/shops',
      headers: { host: 'localhost:3001', origin: 'http://localhost:3001', cookie },
      payload: {
        name: slug,
        slug,
        acceptTerms: true,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      },
    });
    expect(shopRes.statusCode).toBe(201);
    return { cookie, shopId: shopRes.json().id as string };
  }

  beforeAll(async () => {
    database = createDatabase(config);
    await migrate(database.db, {
      migrationsFolder: resolve(
        dirname(fileURLToPath(import.meta.url)),
        '../../../packages/persistence/drizzle',
      ),
    });
    server = await buildServer({ config, database });

    const s = randomUUID().slice(0, 6);
    shopASlug = `quote-a-${s}`;
    shopBSlug = `quote-b-${s}`;
    const a = await loginOwner(`qa-${s}@example.com`, shopASlug);
    const b = await loginOwner(`qb-${s}@example.com`, shopBSlug);
    ownerACookie = a.cookie;
    shopAId = a.shopId;
    ownerBCookie = b.cookie;
    shopBId = b.shopId;

    const pA = await createProduct(database.db, shopAId, {
      name: 'Alpha Dome',
      slug: `alpha-dome-${s}`,
      status: 'published',
      mrpPaise: 50000,
      offerPricePaise: 40000,
      images: [
        { url: 'https://example.com/a1.jpg', isPrimary: true },
        { url: 'https://example.com/a2.jpg' },
      ],
    });
    const pB = await createProduct(database.db, shopBId, {
      name: 'Beta NVR',
      slug: `beta-nvr-${s}`,
      status: 'published',
      mrpPaise: 80000,
      offerPricePaise: 70000,
      images: [
        { url: 'https://example.com/b1.jpg', isPrimary: true },
        { url: 'https://example.com/b2.jpg' },
      ],
    });
    prodAId = pA.id;
    prodBId = pB.id;
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('isolates company profiles, PDF branding snapshots, admin quotations, and guest cookies/sessions across shops', async () => {
    await server.inject({
      method: 'PUT',
      url: '/api/v1/admin/settings/company',
      headers: { host: 'localhost:3001', origin: 'http://localhost:3001', cookie: ownerACookie },
      payload: { tradingName: 'Alpha Security Co' },
    });
    await server.inject({
      method: 'PUT',
      url: '/api/v1/admin/settings/company',
      headers: {
        host: 'localhost:3001',
        origin: 'http://localhost:3001',
        cookie: ownerBCookie,
        'x-shop-id': shopBId,
      },
      payload: { tradingName: 'Beta Electronics LLP' },
    });

    const settingsB = await server.inject({
      method: 'GET',
      url: '/api/v1/admin/settings/company',
      headers: { host: 'localhost:3001', cookie: ownerBCookie, 'x-shop-id': shopBId },
    });
    expect(settingsB.json().tradingName).toBe('Beta Electronics LLP');

    // Cross-shop product rejected in public enquiry
    const crossEnq = await server.inject({
      method: 'POST',
      url: `/api/v1/public/enquiries?shopSlug=${shopASlug}`,
      headers: { host: 'localhost:3001', origin: 'http://localhost:3001' },
      payload: { customerName: 'Test Buyer', items: [{ productId: prodBId, quantity: 1 }] },
    });
    expect(crossEnq.statusCode).toBe(404);

    // Valid enquiry in Shop A sets Shop A guest cookie and grants access in Shop A only
    const enqA = await server.inject({
      method: 'POST',
      url: `/api/v1/public/enquiries?shopSlug=${shopASlug}`,
      headers: { host: 'localhost:3001', origin: 'http://localhost:3001' },
      payload: { customerName: 'Alpha Buyer', items: [{ productId: prodAId, quantity: 2 }] },
    });
    expect(enqA.statusCode).toBe(201);
    const quoteAId = enqA.json().id as string;
    const guestCookieA = enqA.cookies.find((c) => c.name === `palnadu_guest_session_${shopASlug}`)!;
    expect(guestCookieA).toBeDefined();

    // Shop B admin cannot view, update, or see metrics for Shop A quotation
    expect(
      (
        await server.inject({
          method: 'GET',
          url: `/api/v1/admin/quotations/${quoteAId}`,
          headers: { host: 'localhost:3001', cookie: ownerBCookie, 'x-shop-id': shopBId },
        })
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await server.inject({
          method: 'PATCH',
          url: `/api/v1/admin/quotations/${quoteAId}/status`,
          headers: {
            host: 'localhost:3001',
            origin: 'http://localhost:3001',
            cookie: ownerBCookie,
            'x-shop-id': shopBId,
          },
          payload: { status: 'issued' },
        })
      ).statusCode,
    ).toBe(404);
    const metricsB = await server.inject({
      method: 'GET',
      url: '/api/v1/admin/quotations/metrics',
      headers: { host: 'localhost:3001', cookie: ownerBCookie, 'x-shop-id': shopBId },
    });
    expect(metricsB.json().totalRequestsReceived).toBe(0);

    // Shop A owner issues quotation -> PDF uses Shop A snapshot branding
    const issueA = await server.inject({
      method: 'PATCH',
      url: `/api/v1/admin/quotations/${quoteAId}/status`,
      headers: { host: 'localhost:3001', origin: 'http://localhost:3001', cookie: ownerACookie },
      payload: { status: 'issued' },
    });
    expect(issueA.statusCode).toBe(200);

    const pdfA = await server.inject({
      method: 'GET',
      url: `/api/v1/public/guest/quotations/${quoteAId}/pdf?shopSlug=${shopASlug}`,
      headers: { host: 'localhost:3001', cookie: `${guestCookieA.name}=${guestCookieA.value}` },
    });
    expect(pdfA.statusCode).toBe(200);
    expect(pdfA.headers['cache-control']).toBe('private, no-store');
    expect(pdfA.body).toContain('Alpha Security Co');

    // Cross-shop guest cookie replay against Shop B fails (both original cookie and forged Shop B cookie name)
    const replayOrig = await server.inject({
      method: 'GET',
      url: `/api/v1/public/guest/quotations/${quoteAId}?shopSlug=${shopBSlug}`,
      headers: { host: 'localhost:3001', cookie: `${guestCookieA.name}=${guestCookieA.value}` },
    });
    expect(replayOrig.statusCode).toBe(401);
    const replayForged = await server.inject({
      method: 'GET',
      url: `/api/v1/public/guest/quotations/${quoteAId}/pdf?shopSlug=${shopBSlug}`,
      headers: {
        host: 'localhost:3001',
        cookie: `palnadu_guest_session_${shopBSlug}=${guestCookieA.value}`,
      },
    });
    expect(replayForged.statusCode).toBe(401);
  });
});
