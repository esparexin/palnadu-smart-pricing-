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
import { buildServer, GUEST_SESSION_COOKIE_NAME, SESSION_COOKIE_NAME } from './server.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is required for consolidated multi-business DB tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-consolidated-test-secret-min-32-chars',
});

describe('Consolidated Multi-Business E2E Workflows (PostgreSQL)', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  let ownerACookie: string;
  let ownerBCookie: string;
  let superCookie: string;
  let shopA: { id: string; slug: string };
  let shopB: { id: string; slug: string };

  async function req(
    method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    url: string,
    cookie?: string,
    payload?: Record<string, unknown>,
    shopId?: string,
  ) {
    return server.inject({
      method,
      url,
      headers: {
        host: 'localhost:3001',
        origin: 'http://localhost:3001',
        ...(cookie ? { cookie } : {}),
        ...(shopId ? { 'x-shop-id': shopId } : {}),
      },
      ...(payload !== undefined ? { payload } : {}),
    });
  }

  beforeAll(async () => {
    database = createDatabase(config);
    const migrationsFolder = resolve(
      dirname(fileURLToPath(import.meta.url)),
      '../../../packages/persistence/drizzle',
    );
    await migrate(database.db, { migrationsFolder });
    server = await buildServer({ config, database });
    const s = randomUUID().slice(0, 6);
    const login = async (email: string, permissions: string[]) => {
      const password = 'TestPassword123!';
      const user = await provisionAdminUser(database.db, {
        email,
        name: email,
        password,
        permissions,
      });
      const res = await req('POST', '/api/v1/admin/auth/login', undefined, { email, password });
      const c = res.cookies.find((x) => x.name === SESSION_COOKIE_NAME)!;
      return { user, cookie: `${SESSION_COOKIE_NAME}=${c.value}` };
    };
    const [oA, oB, su] = await Promise.all([
      login(`cons-a-${s}@test.local`, [
        'catalogue:read',
        'catalogue:manage',
        'shop:manage',
        'quotations:read',
        'quotations:manage',
      ]),
      login(`cons-b-${s}@test.local`, ['catalogue:read', 'catalogue:manage', 'shop:manage']),
      login(`cons-su-${s}@test.local`, [
        'super_admin:manage',
        'catalogue:read',
        'catalogue:manage',
        'shop:manage',
      ]),
    ]);
    ownerACookie = oA.cookie;
    ownerBCookie = oB.cookie;
    superCookie = su.cookie;
    const mkShop = async (cookie: string, name: string, slug: string) => {
      const r = await req('POST', '/api/v1/admin/shops', cookie, {
        name,
        slug,
        acceptTerms: true,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      });
      return { id: r.json().id as string, slug: r.json().slug as string };
    };
    shopA = await mkShop(ownerACookie, `CCTV Cons ${s}`, `cctv-cons-${s}`);
    shopB = await mkShop(ownerBCookie, `PC Cons ${s}`, `pc-cons-${s}`);
    await assignShopMembership(database.db, {
      shopId: shopA.id,
      userId: su.user.id,
      role: 'owner',
    });
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('enforces Global category auth + cross-shop dependencies, 3-level enabled hierarchy, JSONB filtering, dependency cycles, quotation address snapshots + PDF, and import/export joins', async () => {
    const s = randomUUID().slice(0, 6);
    const gCatRes = await req('POST', '/api/v1/admin/super-master-data/categories', superCookie, {
      name: `Cons Global ${s}`,
      slug: `cons-global-${s}`,
      description: 'Global parent',
      displayOrder: 2,
    });
    expect(gCatRes.statusCode).toBe(201);
    const gCatId = gCatRes.json().id as string;

    expect(
      (
        await req('PATCH', `/api/v1/admin/super-master-data/categories/${gCatId}`, ownerACookie, {
          name: 'Hack',
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await req('PATCH', `/api/v1/admin/super-master-data/categories/${gCatId}`, superCookie, {
          imageUrl: 'https://cdn.example.com/g.png',
        })
      ).statusCode,
    ).toBe(200);

    const gBrandRes = await req('POST', '/api/v1/admin/super-master-data/brands', superCookie, {
      name: `GlobalBrand ${s}`,
      slug: `global-brand-${s}`,
    });
    const gBrandId = gBrandRes.json().id as string;

    // Shop A 3-level category under Global + Shop B unconfigured vs explicitly empty
    const sub1 = await req(
      'POST',
      '/api/v1/admin/categories',
      ownerACookie,
      { name: `Sub1 ${s}`, slug: `sub1-${s}`, parentId: gCatId },
      shopA.id,
    );
    const sub2 = await req(
      'POST',
      '/api/v1/admin/categories',
      ownerACookie,
      { name: `Sub2 ${s}`, slug: `sub2-${s}`, parentId: sub1.json().id },
      shopA.id,
    );
    expect(sub2.statusCode).toBe(201);
    expect(
      (
        await req('GET', '/api/v1/admin/categories/enabled', ownerACookie, undefined, shopA.id)
      ).json().isConfigured,
    ).toBe(false);
    expect(
      (
        await req(
          'PUT',
          '/api/v1/admin/categories/enabled',
          ownerACookie,
          { categoryIds: [gCatId, sub1.json().id, sub2.json().id] },
          shopA.id,
        )
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await req(
          'PUT',
          '/api/v1/admin/categories/enabled',
          ownerBCookie,
          { categoryIds: [] },
          shopB.id,
        )
      ).statusCode,
    ).toBe(200);

    const rangeSlug = `range-${s}`;
    const resAttr = await req(
      'POST',
      '/api/v1/admin/master-data/attributes',
      ownerACookie,
      {
        name: `Range ${s}`,
        slug: rangeSlug,
        valueType: 'number',
        minValue: 10,
        maxValue: 60,
        stepValue: 5,
        isFilterable: true,
      },
      shopA.id,
    );
    expect(resAttr.statusCode).toBe(201);
    expect(
      (
        await req(
          'POST',
          '/api/v1/admin/master-data/attributes',
          ownerACookie,
          { name: `ReDoS ${s}`, slug: `redos-${s}`, valueType: 'text', validationRegex: '(a+)+$' },
          shopA.id,
        )
      ).statusCode,
    ).toBe(400);

    const p1Res = await req(
      'POST',
      '/api/v1/admin/products',
      ownerACookie,
      {
        name: `Bullet Pro ${s}`,
        slug: `bullet-pro-${s}`,
        brandId: gBrandId,
        categoryIds: [sub2.json().id],
        productRole: 'main_product',
        mpn: `MPN-${s}`,
        gtin: '0123456789012',
        specifications: { [rangeSlug]: 30, resolution: '4mp' },
        status: 'published',
        mrpPaise: 50000,
        offerPricePaise: 45000,
        variants: [{ sku: `SKU-${s}`, options: { lens: '2.8mm' } }],
        images: [{ url: 'https://cdn.example.com/p1.png', isPrimary: true }],
      },
      shopA.id,
    );
    expect(p1Res.statusCode).toBe(201);
    const p1Id = p1Res.json().id as string;

    // Cross-shop Global dependency block & public hierarchy + JSONB filter
    expect(
      (await req('DELETE', `/api/v1/admin/super-master-data/categories/${gCatId}`, superCookie))
        .statusCode,
    ).toBe(409);
    const pubCatsA = await req('GET', `/api/v1/public/categories?shopSlug=${shopA.slug}`);
    expect(pubCatsA.json().some((c: { id: string }) => c.id === sub2.json().id)).toBe(true);
    const pubBrandsA = await req('GET', `/api/v1/public/brands?shopSlug=${shopA.slug}`);
    expect(pubBrandsA.statusCode).toBe(200);
    expect(pubBrandsA.json().some((b: { id: string }) => b.id === gBrandId)).toBe(true);
    expect((await req('GET', `/api/v1/public/categories?shopSlug=${shopB.slug}`)).json()).toEqual(
      [],
    );

    const filtered = await req(
      'GET',
      `/api/v1/public/products?shopSlug=${shopA.slug}&specs=resolution:4mp;${rangeSlug}:20..40;lens:2.8mm&q=0123456789012`,
    );
    expect(filtered.json().items.map((p: { id: string }) => p.id)).toContain(p1Id);

    // Dependency cycle detection (A -> B -> A)
    const p2Res = await req(
      'POST',
      '/api/v1/admin/products',
      ownerACookie,
      {
        name: `Power ${s}`,
        slug: `power-${s}`,
        categoryIds: [sub1.json().id],
        productRole: 'accessory',
        status: 'published',
        images: [{ url: 'https://cdn.example.com/p2.png', isPrimary: true }],
      },
      shopA.id,
    );
    const p2Id = p2Res.json().id as string;
    expect(
      (
        await req(
          'POST',
          `/api/v1/admin/products/${p1Id}/relationships`,
          ownerACookie,
          { targetProductId: p2Id, relationshipType: 'required_dependency' },
          shopA.id,
        )
      ).statusCode,
    ).toBe(201);
    expect(
      (
        await req(
          'POST',
          `/api/v1/admin/products/${p2Id}/relationships`,
          ownerACookie,
          { targetProductId: p1Id, relationshipType: 'required_dependency' },
          shopA.id,
        )
      ).statusCode,
    ).toBe(409);

    // Customer Quotation Address E2E: Enquiry -> Snapshot -> Profile Change Isolation -> PDF
    const enqRes = await req('POST', `/api/v1/public/enquiries?shopSlug=${shopA.slug}`, undefined, {
      customerName: 'Ramesh Builders',
      customerAddress: {
        line1: 'Site 99, Peapully',
        city: 'Kurnool',
        state: 'Andhra Pradesh',
        postalCode: '518221',
        country: 'India',
      },
      items: [{ productId: p1Id, quantity: 2 }],
    });
    expect(enqRes.statusCode).toBe(201);
    const guestCookieObj = enqRes.cookies.find((c) =>
      c.name.startsWith(GUEST_SESSION_COOKIE_NAME),
    )!;
    const guestCookie = `${guestCookieObj.name}=${guestCookieObj.value}`;
    const qId = enqRes.json().id as string;
    expect(
      (
        await req(
          'PATCH',
          `/api/v1/admin/quotations/${qId}/status`,
          ownerACookie,
          { status: 'issued' },
          shopA.id,
        )
      ).statusCode,
    ).toBe(200);
    await req('PATCH', `/api/v1/public/guest/profile?shopSlug=${shopA.slug}`, guestCookie, {
      customerAddress: {
        line1: 'New HQ, Mumbai',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
        country: 'India',
      },
    });
    const adminQ = (
      await req('GET', `/api/v1/admin/quotations/${qId}`, ownerACookie, undefined, shopA.id)
    ).json();
    expect(adminQ.revisions[0].customerAddressSnapshot.line1).toBe('Site 99, Peapully');
    const pdfRes = await req(
      'GET',
      `/api/v1/public/guest/quotations/${qId}/pdf?shopSlug=${shopA.slug}`,
      guestCookie,
    );
    expect(pdfRes.statusCode).toBe(200);
    expect(pdfRes.rawPayload.subarray(0, 5).toString('utf8')).toBe('%PDF-');

    // Global Brand/Category CSV Export & Round-trip Import Preview preserving leading zeros
    const expRes = await req(
      'POST',
      '/api/v1/admin/exports/products',
      ownerACookie,
      { includePricing: false },
      shopA.id,
    );
    expect(expRes.statusCode).toBe(200);
    expect(expRes.body).toContain('0123456789012');
    expect(expRes.body).toContain(`GlobalBrand ${s}`);
    const impPrev = await req(
      'POST',
      '/api/v1/admin/imports/preview',
      ownerACookie,
      { mode: 'update_existing', csvContent: expRes.body, fileName: 'roundtrip.csv' },
      shopA.id,
    );
    expect(impPrev.statusCode).toBe(200);
    expect(impPrev.json().invalidRows).toBe(0);

    // Revised Section 3: Pricing accuracy, manipulation defense, variants, accessories, revisions, and PDF parity
    const pricingMain = await req(
      'POST',
      '/api/v1/admin/products',
      ownerACookie,
      {
        name: `Fractional Cam ${s}`,
        slug: `frac-cam-${s}`,
        categoryIds: [sub2.json().id],
        productRole: 'main_product',
        specifications: { [rangeSlug]: 30 },
        mrpPaise: 10000,
        offerPricePaise: 9900,
        discountType: 'percentage',
        discountValue: 750, // 7.5% -> round(9900 * 750 / 10000) = 743 -> net 9157 paise
        status: 'published',
        images: [{ url: 'https://cdn.example.com/frac.png', altText: 'Frac', isPrimary: true }],
      },
      shopA.id,
    );
    expect(pricingMain.statusCode).toBe(201);
    const pmId = pricingMain.json().id as string;

    const pricingVar = await req(
      'POST',
      `/api/v1/admin/products/${pmId}/variants`,
      ownerACookie,
      {
        sku: `VAR-${s}`,
        model: 'Var-4K',
        mrpPaise: 15000,
        offerPricePaise: 12000,
        discountType: 'fixed',
        discountValue: 500, // net 11500 paise
      },
      shopA.id,
    );
    expect(pricingVar.statusCode).toBe(201);
    const pvId = pricingVar.json().id as string;

    const pricingAcc = await req(
      'POST',
      '/api/v1/admin/products',
      ownerACookie,
      {
        name: `Mount Bracket ${s}`,
        slug: `bracket-${s}`,
        categoryIds: [sub2.json().id],
        productRole: 'accessory',
        specifications: { [rangeSlug]: 30 },
        mrpPaise: 2500,
        offerPricePaise: 2000,
        discountType: 'none',
        discountValue: 0,
        status: 'published',
        images: [{ url: 'https://cdn.example.com/acc.png', altText: 'Acc', isPrimary: true }],
      },
      shopA.id,
    );
    expect(pricingAcc.statusCode).toBe(201);
    const paId = pricingAcc.json().id as string;

    // Public catalogue strictly hides MRP/offer/discount prices
    const pubCatRes = await server.inject({
      method: 'GET',
      url: `/api/v1/public/products/frac-cam-${s}?shopSlug=${shopA.slug}`,
    });
    expect(pubCatRes.statusCode).toBe(200);
    expect(pubCatRes.body).not.toContain('offerPricePaise');
    expect(pubCatRes.body).not.toContain('mrpPaise');

    // Frontend price manipulation payload must be rejected by strict customer enquiry contract
    const spoofRes = await req(
      'POST',
      `/api/v1/public/enquiries?shopSlug=${shopA.slug}`,
      undefined,
      {
        customerName: 'Price Spoof Check',
        items: [{ productId: pmId, quantity: 3, finalUnitPricePaise: 100 }],
      },
    );
    expect(spoofRes.statusCode).toBe(400);

    // Server computes base product (qty 3: 9157*3=27471, disc 743*3=2229), variant (qty 2: 11500*2=23000, disc 1000), accessory (qty 1: 2000), unlisted
    const mixEnq = await req('POST', `/api/v1/public/enquiries?shopSlug=${shopA.slug}`, undefined, {
      customerName: 'Pricing Audit Client',
      customerAddress: {
        line1: 'Plot 77 Verification Park',
        city: 'Guntur',
        state: 'Andhra Pradesh',
        postalCode: '522001',
        country: 'India',
      },
      items: [
        { itemType: 'catalogue', productId: pmId, quantity: 3 },
        { itemType: 'catalogue', productId: pmId, variantId: pvId, quantity: 2 },
        { itemType: 'catalogue', productId: paId, quantity: 1 },
        { itemType: 'unlisted', productName: `Custom UPS ${s}`, unit: 'unit', quantity: 2 },
      ],
    });
    expect(mixEnq.statusCode).toBe(201);
    const mixId = mixEnq.json().id as string;
    const mixGuestCookieObj = mixEnq.cookies.find((c) =>
      c.name.startsWith(GUEST_SESSION_COOKIE_NAME),
    )!;
    const mixGuestCookie = `${mixGuestCookieObj.name}=${mixGuestCookieObj.value}`;

    // Submitted/unissued quotation PDF download must be blocked (409)
    const unissuedPdf = await req(
      'GET',
      `/api/v1/public/guest/quotations/${mixId}/pdf?shopSlug=${shopA.slug}`,
      mixGuestCookie,
    );
    expect(unissuedPdf.statusCode).toBe(409);

    // Resolve unlisted item (qty 2 x 3000 paise = 6000) -> issues Revision #1 with grandTotal 27471+23000+2000+6000 = 58471 paise, savings 2229+1000 = 3229 paise
    const preResolve = (
      await req('GET', `/api/v1/admin/quotations/${mixId}`, ownerACookie, undefined, shopA.id)
    ).json();
    const unlistedLine = preResolve.items.find(
      (i: { pricingStatus: string }) => i.pricingStatus === 'price_awaited',
    );
    const resolvedMix = await req(
      'PATCH',
      `/api/v1/admin/quotations/${mixId}/items`,
      ownerACookie,
      {
        items: [
          { itemId: unlistedLine.id, action: 'quote', mrpPaise: 3500, offerPricePaise: 3000 },
        ],
      },
      shopA.id,
    );
    expect(resolvedMix.statusCode).toBe(200);
    const resolvedJson = resolvedMix.json();
    expect(resolvedJson.subtotalPaise).toBe(58471);
    expect(resolvedJson.discountTotalPaise).toBe(3229);
    expect(resolvedJson.grandTotalPaise).toBe(58471);
    expect(resolvedJson.revisions[0].grandTotalPaise).toBe(58471);

    // Verify downloadable PDF pricing, savings, address, and item totals match revision & admin detail
    const mixPdf = await req(
      'GET',
      `/api/v1/public/guest/quotations/${mixId}/pdf?shopSlug=${shopA.slug}`,
      mixGuestCookie,
    );
    expect(mixPdf.statusCode).toBe(200);
    const mixPdfText = mixPdf.rawPayload.toString('utf8');
    expect(mixPdfText).toContain('Unit: INR 91.57 | Total: INR 274.71');
    expect(mixPdfText).toContain('Unit: INR 115.00 | Total: INR 230.00');
    expect(mixPdfText).toContain('Unit: INR 20.00 | Total: INR 20.00');
    expect(mixPdfText).toContain('Unit: INR 30.00 | Total: INR 60.00');
    expect(mixPdfText).toContain('Subtotal: INR 584.71');
    expect(mixPdfText).toContain('Savings: -INR 32.29');
    expect(mixPdfText).toContain('Grand Total: INR 584.71');
    expect(mixPdfText).toContain('Plot 77 Verification Park');

    // Mutate catalogue product price after issuance -> historical quotation & PDF remain completely unchanged
    expect(
      (
        await req(
          'PATCH',
          `/api/v1/admin/products/${pmId}`,
          ownerACookie,
          { mrpPaise: 50000, offerPricePaise: 45000 },
          shopA.id,
        )
      ).statusCode,
    ).toBe(200);
    const postMutationAdmin = (
      await req('GET', `/api/v1/admin/quotations/${mixId}`, ownerACookie, undefined, shopA.id)
    ).json();
    expect(postMutationAdmin.grandTotalPaise).toBe(58471);
    expect(postMutationAdmin.revisions[0].grandTotalPaise).toBe(58471);
    const postMutationPdf = (
      await req(
        'GET',
        `/api/v1/public/guest/quotations/${mixId}/pdf?shopSlug=${shopA.slug}`,
        mixGuestCookie,
      )
    ).rawPayload.toString('utf8');
    expect(postMutationPdf).toContain('Grand Total: INR 584.71');
  });
});
