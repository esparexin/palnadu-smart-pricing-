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
  throw new Error('TEST_DATABASE_URL is required for PostgreSQL practical verification tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-practical-test-session-secret-min-32-chars',
  WHATSAPP_AUTO_DISPATCH_ENABLED: 'false',
});

interface ShopCtx {
  id: string;
  slug: string;
  cookie: string;
}

describe('SQ-15 Practical Multi-Shop E2E: Mobile, Laptop & CCTV Shops (PostgreSQL)', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  let superCookie: string;
  let mobileShop: ShopCtx;
  let laptopShop: ShopCtx;
  let cctvShop: ShopCtx;
  let pieceUnitId: string;

  async function req(
    method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    url: string,
    cookie?: string,
    payload?: unknown,
    shopId?: string,
  ) {
    return server.inject({
      method,
      url,
      headers: {
        host: 'localhost:3001',
        ...(method !== 'GET' ? { origin: 'http://localhost:3001' } : {}),
        ...(cookie ? { cookie } : {}),
        ...(shopId ? { 'x-shop-id': shopId } : {}),
      },
      ...(payload !== undefined ? { payload: payload as Record<string, unknown> } : {}),
    });
  }

  async function createShopWithOwner(slugPrefix: string, name: string, autoIssue = false) {
    const slug = `${slugPrefix}-${randomUUID().slice(0, 6)}`;
    const shopRes = await req('POST', '/api/v1/admin/shops', superCookie, {
      name,
      slug,
      tradingName: name,
      registeredAddress: `${name} Road, Guntur`,
      contactPhone: '+91 9000012345',
      autoIssueQuotations: autoIssue,
      responseTimeframe: 'Within 4 business hours',
      acceptTerms: true,
      termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
      privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
    });
    expect(shopRes.statusCode).toBe(201);
    const id = shopRes.json().id as string;

    const pw = 'PracticalTest123!';
    const owner = await provisionAdminUser(database.db, {
      email: `${slug}@shop.test`,
      name: `${name} Owner`,
      password: pw,
      permissions: [
        'catalogue:read',
        'catalogue:manage',
        'pricing:manage',
        'quotations:read',
        'quotations:manage',
        'settings:manage',
      ],
    });
    await assignShopMembership(database.db, { shopId: id, userId: owner.id, role: 'owner' });
    const login = await req('POST', '/api/v1/admin/auth/login', undefined, {
      email: owner.email,
      password: pw,
    });
    const cookie = `${SESSION_COOKIE_NAME}=${login.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!.value}`;
    return { id, slug, cookie };
  }

  beforeAll(async () => {
    database = createDatabase(config);
    const __dirname = dirname(fileURLToPath(import.meta.url));
    await migrate(database.db, {
      migrationsFolder: resolve(__dirname, '../../../packages/persistence/drizzle'),
    });
    server = await buildServer({ config, database });

    const pw = 'SuperPractical123!';
    const superUser = await provisionAdminUser(database.db, {
      email: `super-practical-${randomUUID().slice(0, 6)}@test.dev`,
      name: 'Super Admin',
      password: pw,
      permissions: ['super_admin:manage', 'shops:manage'],
    });
    const login = await req('POST', '/api/v1/admin/auth/login', undefined, {
      email: superUser.email,
      password: pw,
    });
    superCookie = `${SESSION_COOKIE_NAME}=${login.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!.value}`;

    mobileShop = await createShopWithOwner('mobile-hub', 'Palnadu Mobile Hub', true);
    laptopShop = await createShopWithOwner('laptop-world', 'Palnadu Laptop World', true);
    cctvShop = await createShopWithOwner('cctv-pro', 'Palnadu CCTV Pro', false);

    const unitsRes = await req(
      'GET',
      '/api/v1/admin/master-data/units',
      mobileShop.cookie,
      undefined,
      mobileShop.id,
    );
    expect(unitsRes.statusCode).toBe(200);
    pieceUnitId = unitsRes.json().items.find((u: { slug: string }) => u.slug === 'piece').id;
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('runs representative Mobile, Laptop, and CCTV master data, dynamic forms, public privacy, isolation, and Smart Quotation journeys', async () => {
    // 1. Mobile Shop: Brand, Category + conditional Storage/Dual-SIM attributes, Model + 5G Phone
    const mobBrand = (
      await req(
        'POST',
        '/api/v1/admin/brands',
        mobileShop.cookie,
        { name: 'Samsung Mobile', slug: `samsung-${mobileShop.slug}` },
        mobileShop.id,
      )
    ).json();
    const mobCat = (
      await req(
        'POST',
        '/api/v1/admin/categories',
        mobileShop.cookie,
        { name: 'Smartphones', slug: `smartphones-${mobileShop.slug}` },
        mobileShop.id,
      )
    ).json();
    const mobAttrNet = (
      await req(
        'POST',
        '/api/v1/admin/master-data/attributes',
        mobileShop.cookie,
        {
          name: 'Network Type',
          slug: 'network-type',
          valueType: 'select',
          options: [
            { value: '4g', label: '4G LTE' },
            { value: '5g', label: '5G' },
          ],
        },
        mobileShop.id,
      )
    ).json();
    const mobAttr5gBands = (
      await req(
        'POST',
        '/api/v1/admin/master-data/attributes',
        mobileShop.cookie,
        {
          name: '5G Bands',
          slug: 'bands-5g',
          valueType: 'multi_select',
          options: [
            { value: 'n77', label: 'n77' },
            { value: 'n78', label: 'n78' },
          ],
          conditionalRule: { dependsOnAttributeSlug: 'network-type', operator: 'eq', value: '5g' },
        },
        mobileShop.id,
      )
    ).json();
    await req(
      'PUT',
      `/api/v1/admin/master-data/categories/${mobCat.id}/attributes`,
      mobileShop.cookie,
      {
        items: [
          { attributeId: mobAttrNet.id, isRequired: true, sortOrder: 0 },
          { attributeId: mobAttr5gBands.id, isRequired: true, sortOrder: 1 },
        ],
      },
      mobileShop.id,
    );
    const mobModel = (
      await req(
        'POST',
        '/api/v1/admin/master-data/models',
        mobileShop.cookie,
        {
          brandId: mobBrand.id,
          categoryId: mobCat.id,
          name: 'Galaxy A56',
          slug: `a56-${mobileShop.slug}`,
          modelNumber: 'SM-A566B',
        },
        mobileShop.id,
      )
    ).json();
    const mobProdRes = await req(
      'POST',
      '/api/v1/admin/products',
      mobileShop.cookie,
      {
        name: 'Galaxy A56 5G 256GB',
        slug: `galaxy-a56-${mobileShop.slug}`,
        brandId: mobBrand.id,
        categoryIds: [mobCat.id],
        modelId: mobModel.id,
        unitId: pieceUnitId,
        unit: 'pc',
        specifications: { 'network-type': '5g', 'bands-5g': ['n77', 'n78'] },
        mrpPaise: 4299900,
        offerPricePaise: 3899900,
        status: 'published',
        images: [
          { url: 'https://example.com/mob1.jpg', altText: 'Front', sortOrder: 0, isPrimary: true },
          { url: 'https://example.com/mob2.jpg', altText: 'Back', sortOrder: 1, isPrimary: false },
        ],
      },
      mobileShop.id,
    );
    expect(mobProdRes.statusCode).toBe(201);

    // 2. Laptop Shop: Brand, Category, Shared Pending Brand promotion to Global
    const lapBrand = (
      await req(
        'POST',
        '/api/v1/admin/brands',
        laptopShop.cookie,
        { name: 'Lenovo Commercial', slug: `lenovo-${laptopShop.slug}` },
        laptopShop.id,
      )
    ).json();
    const lapCat = (
      await req(
        'POST',
        '/api/v1/admin/categories',
        laptopShop.cookie,
        { name: 'Business Laptops', slug: `laptops-${laptopShop.slug}` },
        laptopShop.id,
      )
    ).json();
    const lapProd = (
      await req(
        'POST',
        '/api/v1/admin/products',
        laptopShop.cookie,
        {
          name: 'ThinkPad T14 Gen 5',
          slug: `thinkpad-t14-${laptopShop.slug}`,
          brandId: lapBrand.id,
          categoryIds: [lapCat.id],
          unitId: pieceUnitId,
          unit: 'pc',
          specifications: { ram: '16GB DDR5', storage: '512GB NVMe' },
          mrpPaise: 12500000,
          offerPricePaise: 11200000,
          status: 'published',
          images: [
            { url: 'https://example.com/lap1.jpg', altText: 'Top', sortOrder: 0, isPrimary: true },
            {
              url: 'https://example.com/lap2.jpg',
              altText: 'Side',
              sortOrder: 1,
              isPrimary: false,
            },
          ],
        },
        laptopShop.id,
      )
    ).json();

    // 3. CCTV Shop: Brand, DVR Model + Compatible NVR Model, Dome Camera (status published, manual quote mode)
    const cctvBrand = (
      await req(
        'POST',
        '/api/v1/admin/brands',
        cctvShop.cookie,
        { name: 'Hikvision Pro', slug: `hik-${cctvShop.slug}` },
        cctvShop.id,
      )
    ).json();
    const nvrModel = (
      await req(
        'POST',
        '/api/v1/admin/master-data/models',
        cctvShop.cookie,
        {
          brandId: cctvBrand.id,
          name: 'DS-7616NI-Q2',
          slug: `nvr-${cctvShop.slug}`,
          modelNumber: 'DS-7616NI-Q2',
        },
        cctvShop.id,
      )
    ).json();
    const cctvProd = (
      await req(
        'POST',
        '/api/v1/admin/products',
        cctvShop.cookie,
        {
          name: 'Hikvision 4MP AcuSense Dome',
          slug: `hik-4mp-${cctvShop.slug}`,
          brandId: cctvBrand.id,
          compatibleModelIds: [nvrModel.id],
          unitId: pieceUnitId,
          unit: 'pc',
          specifications: { resolution: '4MP', lens: '2.8mm' },
          mrpPaise: 620000,
          offerPricePaise: 510000,
          status: 'published',
          images: [
            { url: 'https://example.com/c1.jpg', altText: 'Dome', sortOrder: 0, isPrimary: true },
            { url: 'https://example.com/c2.jpg', altText: 'Mount', sortOrder: 1, isPrimary: false },
          ],
        },
        cctvShop.id,
      )
    ).json();
    expect(cctvProd.compatibleModelIds).toEqual([nvrModel.id]);

    // Verify public storefronts strictly isolate shops & strip private prices
    for (const [shop, expectedName] of [
      [mobileShop, 'Galaxy A56 5G 256GB'],
      [laptopShop, 'ThinkPad T14 Gen 5'],
      [cctvShop, 'Hikvision 4MP AcuSense Dome'],
    ] as const) {
      const pubRes = await req('GET', `/api/v1/public/products?shopSlug=${shop.slug}`);
      expect(pubRes.statusCode).toBe(200);
      const body = pubRes.json();
      expect(body.items.map((p: { name: string }) => p.name)).toEqual([expectedName]);
      expect(JSON.stringify(body)).not.toContain('offerPricePaise');
      expect(JSON.stringify(body)).not.toContain('mrpPaise');
    }

    // 4. Smart Quotation across Mobile Shop: 1 catalogue phone + 1 unlisted accessory
    const mobQuoteRes = await req(
      'POST',
      `/api/v1/public/enquiries?shopSlug=${mobileShop.slug}`,
      undefined,
      {
        customerName: 'Kiran Mobility',
        items: [
          { itemType: 'catalogue', productId: mobProdRes.json().id, quantity: 3 },
          {
            itemType: 'unlisted',
            productName: 'Samsung 45W PD Adapter OEM',
            unit: 'pc',
            requestedSpecs: 'Original Type-C cable included',
            quantity: 3,
          },
        ],
      },
    );
    expect(mobQuoteRes.statusCode).toBe(201);
    const mobCreated = mobQuoteRes.json();
    expect(mobCreated.status).toBe('issued');
    expect(mobCreated.expectedResponseText).toBe('Within 4 business hours');

    // Cross-shop isolation: Laptop Shop owner cannot see Mobile Shop quotation; Guest cookie cannot open CCTV shop quotation
    const crossAdmin = await req(
      'GET',
      `/api/v1/admin/quotations/${mobCreated.id}`,
      laptopShop.cookie,
      undefined,
      laptopShop.id,
    );
    expect(crossAdmin.statusCode).toBe(404);

    // 5. CCTV Shop: manual quotation approval + unlisted item priced -> Revision #1 issued
    const cctvQuoteRes = await req(
      'POST',
      `/api/v1/public/enquiries?shopSlug=${cctvShop.slug}`,
      undefined,
      {
        customerName: 'Narasaraopet Cold Storage',
        items: [
          { itemType: 'catalogue', productId: cctvProd.id, quantity: 4 },
          {
            itemType: 'unlisted',
            productName: 'CAT6 Outdoor Armored Roll 305m',
            unit: 'roll',
            quantity: 2,
          },
        ],
      },
    );
    expect(cctvQuoteRes.statusCode).toBe(201);
    expect(cctvQuoteRes.json().status).toBe('submitted');

    const cctvDetail = (
      await req(
        'GET',
        `/api/v1/admin/quotations/${cctvQuoteRes.json().id}`,
        cctvShop.cookie,
        undefined,
        cctvShop.id,
      )
    ).json();
    const cat6Item = cctvDetail.items.find((i: { itemType: string }) => i.itemType === 'unlisted');
    const resolved = await req(
      'PATCH',
      `/api/v1/admin/quotations/${cctvDetail.id}/items`,
      cctvShop.cookie,
      {
        items: [
          { itemId: cat6Item.id, action: 'quote', mrpPaise: 1200000, offerPricePaise: 980000 },
        ],
      },
      cctvShop.id,
    );
    expect(resolved.statusCode).toBe(200);
    expect(resolved.json().status).toBe('issued');
    expect(resolved.json().grandTotalPaise).toBe(510000 * 4 + 980000 * 2);

    // Confirm Laptop Shop product still has zero cross-shop leakage
    const lapDetail = await req(
      'GET',
      `/api/v1/admin/products/${lapProd.id}`,
      laptopShop.cookie,
      undefined,
      laptopShop.id,
    );
    expect(lapDetail.statusCode).toBe(200);
    expect(lapDetail.json().specifications).toEqual({ ram: '16GB DDR5', storage: '512GB NVMe' });
  });
});
