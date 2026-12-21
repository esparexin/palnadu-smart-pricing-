import { randomUUID } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_VERSIONS, type FormTemplateDto } from '@palnadu/contracts';
import { parseServerConfig } from '@palnadu/server-config';
import {
  createDatabase,
  migrate,
  provisionAdminUser,
  type DatabaseClient,
} from '@palnadu/persistence';
import { buildServer, SESSION_COOKIE_NAME } from './server.js';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;
if (testDatabaseUrl === undefined) {
  throw new Error('TEST_DATABASE_URL is required for PostgreSQL Form Templates tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-form-templates-test-secret-min-32-chars',
});

describe('Product Form Templates & Dynamic Validation (PostgreSQL)', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  let shopAId: string;
  let shopBId: string;
  let ownerACookie: string;
  let ownerBCookie: string;

  async function loginAs(email: string, permissions: string[]) {
    const password = 'TestPassword123!';
    await provisionAdminUser(database.db, { email, name: email, password, permissions });
    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      headers: { host: 'localhost:3001' },
      payload: { email, password },
    });
    const cookie = res.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!;
    return `${SESSION_COOKIE_NAME}=${cookie.value}`;
  }

  function req(
    method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    url: string,
    cookie: string,
    payload?: unknown,
    shopId?: string,
  ) {
    return server.inject({
      method,
      url,
      headers: {
        host: 'localhost:3001',
        ...(method !== 'GET' ? { origin: 'http://localhost:3001' } : {}),
        cookie,
        ...(shopId ? { 'x-shop-id': shopId } : {}),
      },
      ...(payload !== undefined ? { payload: payload as Record<string, unknown> } : {}),
    });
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
    const perms = ['catalogue:manage', 'catalogue:read', 'admin:manage', 'shop:manage'];
    ownerACookie = await loginAs(`tpl-a-${randomUUID()}@example.com`, perms);
    ownerBCookie = await loginAs(`tpl-b-${randomUUID()}@example.com`, perms);

    const createShop = async (cookie: string, slug: string) => {
      const r = await req('POST', '/api/v1/admin/shops', cookie, {
        name: slug,
        slug,
        acceptTerms: true,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      });
      return r.json().id as string;
    };
    const suffix = randomUUID().slice(0, 6);
    shopAId = await createShop(ownerACookie, `tpl-a-${suffix}`);
    shopBId = await createShop(ownerBCookie, `tpl-b-${suffix}`);
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('seeds all 9 predefined global templates with separated CCTV classification', async () => {
    const res = await req(
      'GET',
      '/api/v1/admin/master-data/templates?scope=global',
      ownerACookie,
      undefined,
      shopAId,
    );
    expect(res.statusCode).toBe(200);
    const body = res.json() as { items: FormTemplateDto[]; total: number };
    expect(body.total).toBe(10);

    const slugs = body.items.map((t) => t.slug);
    expect(slugs).toEqual(
      expect.arrayContaining([
        'cctv-cameras',
        'dvr-nvr-xvr',
        'cctv-accessories-power-connectors',
        'storage-memory',
        'laptops-desktops',
        'laptop-spare-parts',
        'mobiles-mobile-spare-parts',
        'printers-printer-spare-parts',
        'networking-equipment',
        'other-custom-products',
      ]),
    );

    const cctv = body.items.find((t) => t.slug === 'cctv-cameras')!;
    const fieldSlugs = cctv.fields.map((f) => f.attribute.slug);
    expect(fieldSlugs).toEqual(
      expect.arrayContaining([
        'camera-shape',
        'camera-technology',
        'camera-movement',
        'camera-connectivity',
        'recorder-compatibility',
        'resolution',
        'ip-rating',
      ]),
    );
    const connectivity = cctv.fields.find((f) => f.attribute.slug === 'camera-connectivity')!;
    expect(connectivity.attribute.valueType).toBe('multi_select');
    expect(connectivity.attribute.options.map((o) => o.value)).toEqual(
      expect.arrayContaining(['bnc', 'ethernet-ip', 'wi-fi', 'sim-4g-5g', '5g']),
    );
  });

  it('duplicates and customizes global template for Shop A without mutating global or Shop B', async () => {
    const listRes = await req(
      'GET',
      '/api/v1/admin/master-data/templates?scope=global',
      ownerACookie,
      undefined,
      shopAId,
    );
    const cctvGlobal = (listRes.json().items as FormTemplateDto[]).find(
      (t) => t.slug === 'cctv-cameras',
    )!;

    // Shop cannot mutate global template directly
    const patchGlobal = await req(
      'PATCH',
      `/api/v1/admin/master-data/templates/${cctvGlobal.id}`,
      ownerACookie,
      { name: 'Hacked Global' },
      shopAId,
    );
    expect(patchGlobal.statusCode).toBe(404);

    // Shop A duplicates global CCTV template and assigns it to the global CCTV category
    const cctvCatId = cctvGlobal.assignedCategoryIds[0]!;
    const uniqueSuffix = randomUUID().slice(0, 6);
    const dupRes = await req(
      'POST',
      `/api/v1/admin/master-data/templates/${cctvGlobal.id}/duplicate`,
      ownerACookie,
      {
        name: `Shop A Custom CCTV ${uniqueSuffix}`,
        slug: `shop-a-cctv-${uniqueSuffix}`,
        categoryIds: [cctvCatId],
      },
      shopAId,
    );
    expect(dupRes.statusCode).toBe(201);
    const shopATpl = dupRes.json() as FormTemplateDto;
    expect(shopATpl.scope).toBe('shop');
    expect(shopATpl.sourceTemplateId).toBe(cctvGlobal.id);
    expect(shopATpl.fields.length).toBe(cctvGlobal.fields.length);
    // Reuses exact master attribute IDs
    expect(shopATpl.fields[0]!.attributeId).toBe(cctvGlobal.fields[0]!.attributeId);

    // Shop B cannot access Shop A's template and still sees only global template for CCTV category
    const shopBRead = await req(
      'GET',
      `/api/v1/admin/master-data/templates/${shopATpl.id}`,
      ownerBCookie,
      undefined,
      shopBId,
    );
    expect(shopBRead.statusCode).toBe(404);

    const resolvedA = await req(
      'GET',
      `/api/v1/admin/master-data/product-form?categoryIds=${cctvCatId}`,
      ownerACookie,
      undefined,
      shopAId,
    );
    const resolvedB = await req(
      'GET',
      `/api/v1/admin/master-data/product-form?categoryIds=${cctvCatId}`,
      ownerBCookie,
      undefined,
      shopBId,
    );
    expect(resolvedA.json().appliedTemplates[0].id).toBe(shopATpl.id);
    expect(resolvedB.json().appliedTemplates[0].id).toBe(cctvGlobal.id);
  });

  it('allows incomplete drafts, rejects invalid field values, and enforces required fields on publish', async () => {
    const listRes = await req(
      'GET',
      '/api/v1/admin/master-data/templates?scope=global',
      ownerBCookie,
      undefined,
      shopBId,
    );
    const cctvGlobal = (listRes.json().items as FormTemplateDto[]).find(
      (t) => t.slug === 'cctv-cameras',
    )!;
    const cctvCatId = cctvGlobal.assignedCategoryIds[0]!;

    // 1. Invalid supplied option on draft is rejected
    const badDraft = await req(
      'POST',
      '/api/v1/admin/products',
      ownerBCookie,
      {
        name: 'Bad Draft Camera',
        slug: `bad-draft-${randomUUID().slice(0, 6)}`,
        categoryIds: [cctvCatId],
        status: 'draft',
        specifications: { 'camera-connectivity': 'invalid-conn' },
      },
      shopBId,
    );
    expect(badDraft.statusCode).toBe(400);
    expect(badDraft.json().error.code).toBe('INVALID_SPECIFICATIONS');

    // 2. Incomplete draft with valid partial specs succeeds
    const goodDraft = await req(
      'POST',
      '/api/v1/admin/products',
      ownerBCookie,
      {
        name: 'Incomplete Draft Camera',
        slug: `draft-cam-${randomUUID().slice(0, 6)}`,
        categoryIds: [cctvCatId],
        status: 'draft',
        specifications: { 'camera-shape': 'dome', legacyKey: 'keep-me' },
      },
      shopBId,
    );
    expect(goodDraft.statusCode).toBe(201);
    const prodId = goodDraft.json().id as string;

    // Add 2 images so only specification validation gates publish
    for (let i = 0; i < 2; i += 1) {
      await req(
        'POST',
        `/api/v1/admin/products/${prodId}/images`,
        ownerBCookie,
        { url: `https://example.com/cam-${i}.jpg`, sortOrder: i, isPrimary: i === 0 },
        shopBId,
      );
    }

    // 3. Publish fails when required fields (connectivity, recorder support, resolution) are missing
    const badPub = await req(
      'PATCH',
      `/api/v1/admin/products/${prodId}`,
      ownerBCookie,
      { status: 'published' },
      shopBId,
    );
    expect(badPub.statusCode).toBe(400);
    expect(badPub.json().error.code).toBe('INVALID_SPECIFICATIONS');

    // 4. Wi-Fi + LAN connectivity requires wifi-band on publish
    const missingWifi = await req(
      'PATCH',
      `/api/v1/admin/products/${prodId}`,
      ownerBCookie,
      {
        status: 'published',
        specifications: {
          'camera-shape': 'dome',
          'camera-connectivity': ['wi-fi', 'ethernet-ip'],
          'recorder-compatibility': 'nvr-ip',
          resolution: '4mp',
          legacyKey: 'keep-me',
        },
      },
      shopBId,
    );
    expect(missingWifi.statusCode).toBe(400);
    expect(missingWifi.json().error.message).toContain('Wi-Fi Band');

    // 5. Complete Wi-Fi + LAN specs pass publish and preserve legacyKey
    const goodPub = await req(
      'PATCH',
      `/api/v1/admin/products/${prodId}`,
      ownerBCookie,
      {
        status: 'published',
        specifications: {
          'camera-shape': 'dome',
          'camera-connectivity': ['wi-fi', 'ethernet-ip'],
          'wifi-band': 'dual-band',
          'recorder-compatibility': 'nvr-ip',
          resolution: '4mp',
          legacyKey: 'keep-me',
        },
      },
      shopBId,
    );
    expect(goodPub.statusCode).toBe(200);
    expect(goodPub.json().specifications).toEqual(
      expect.objectContaining({ 'wifi-band': 'dual-band', legacyKey: 'keep-me' }),
    );
  });

  it('creates/edits/assigns custom templates to subcategories, persists variants, and preserves existing products and quotations when templates change or delete', async () => {
    const suffix = randomUUID().slice(0, 6);
    const attrsRes = await req(
      'GET',
      '/api/v1/admin/master-data/attributes?limit=100',
      ownerACookie,
      undefined,
      shopAId,
    );
    const attrs = attrsRes.json().items as Array<{ id: string; slug: string }>;
    const resAttrId = attrs.find((a) => a.slug === 'resolution')!.id;
    const lensAttrId = attrs.find((a) => a.slug === 'lens-size')!.id;

    // Parent & Subcategory for Shop A
    const parentCat = (
      await req(
        'POST',
        '/api/v1/admin/categories',
        ownerACookie,
        { name: `Parent Cam ${suffix}`, slug: `parent-cam-${suffix}` },
        shopAId,
      )
    ).json();
    const childCat = (
      await req(
        'POST',
        '/api/v1/admin/categories',
        ownerACookie,
        { name: `Dome Sub ${suffix}`, slug: `dome-sub-${suffix}`, parentId: parentCat.id },
        shopAId,
      )
    ).json();

    // 1. Create from scratch and assign to parent category
    const createTplRes = await req(
      'POST',
      '/api/v1/admin/master-data/templates',
      ownerACookie,
      {
        name: `Custom Kit ${suffix}`,
        slug: `custom-kit-${suffix}`,
        description: 'Scratch shop template',
        fields: [
          {
            attributeId: resAttrId,
            section: 'essential',
            isRequired: true,
            sortOrder: 1,
            isVariantOption: true,
          },
          {
            attributeId: lensAttrId,
            section: 'additional',
            isRequired: false,
            sortOrder: 2,
            defaultValue: '3-6mm',
            isVariantOption: true,
          },
        ],
        categoryIds: [parentCat.id],
      },
      shopAId,
    );
    expect(createTplRes.statusCode).toBe(201);
    const customTpl = createTplRes.json() as FormTemplateDto;

    // 2. Subcategory inherits parent category's template via /product-form without duplicate appliedTemplates entries
    const childForm = await req(
      'GET',
      `/api/v1/admin/master-data/product-form?categoryIds=${parentCat.id},${childCat.id}`,
      ownerACookie,
      undefined,
      shopAId,
    );
    expect(childForm.statusCode).toBe(200);
    expect(childForm.json().appliedTemplates.map((t: { id: string }) => t.id)).toEqual([
      customTpl.id,
    ]);

    // 3. Edit template: rename, reorder fields, flip labelOverride
    const patchTpl = await req(
      'PATCH',
      `/api/v1/admin/master-data/templates/${customTpl.id}`,
      ownerACookie,
      {
        name: `Renamed Kit ${suffix}`,
        fields: [
          {
            attributeId: lensAttrId,
            section: 'essential',
            isRequired: false,
            sortOrder: 1,
            labelOverride: 'Primary Lens',
            isVariantOption: true,
          },
          {
            attributeId: resAttrId,
            section: 'essential',
            isRequired: true,
            sortOrder: 2,
            isVariantOption: true,
          },
        ],
      },
      shopAId,
    );
    expect(patchTpl.statusCode).toBe(200);
    expect(patchTpl.json().name).toBe(`Renamed Kit ${suffix}`);

    // 4. Create published product with variant options referencing customTpl
    const prodRes = await req(
      'POST',
      '/api/v1/admin/products',
      ownerACookie,
      {
        name: `Protected Dome ${suffix}`,
        slug: `protected-dome-${suffix}`,
        templateId: customTpl.id,
        categoryIds: [childCat.id],
        status: 'published',
        specifications: { resolution: '4mp', 'lens-size': '2-8mm' },
        variants: [{ sku: `SKU-${suffix}`, model: 'M-PRO', options: { 'lens-size': '2-8mm' } }],
        images: [
          { url: 'https://example.com/p1.jpg', sortOrder: 0, isPrimary: true },
          { url: 'https://example.com/p2.jpg', sortOrder: 1, isPrimary: false },
        ],
      },
      shopAId,
    );
    expect(prodRes.statusCode).toBe(201);
    const createdProd = prodRes.json();
    expect(createdProd.variants[0].options).toEqual({ 'lens-size': '2-8mm' });

    // 5. Submit customer enquiry for historical quotation preservation check
    const shopRow = await req('GET', '/api/v1/admin/shops', ownerACookie, undefined, shopAId);
    const shopASlug = (shopRow.json().items as Array<{ id: string; slug: string }>).find(
      (s) => s.id === shopAId,
    )!.slug;
    const quoteRes = await server.inject({
      method: 'POST',
      url: `/api/v1/public/enquiries?shopSlug=${shopASlug}`,
      headers: { host: 'localhost:3001', origin: 'http://localhost:3001' },
      payload: {
        customerName: 'Quotation Preservation Buyer',
        items: [{ itemType: 'catalogue', productId: createdProd.id, quantity: 2 }],
      },
    });
    expect(quoteRes.statusCode).toBe(201);
    const quoteId = quoteRes.json().id as string;

    // 6. Delete shop template; existing product specs & historical quotation stay intact!
    const delRes = await req(
      'DELETE',
      `/api/v1/admin/master-data/templates/${customTpl.id}`,
      ownerACookie,
      undefined,
      shopAId,
    );
    expect(delRes.statusCode).toBe(200);

    const fetchedProd = await req(
      'GET',
      `/api/v1/admin/products/${createdProd.id}`,
      ownerACookie,
      undefined,
      shopAId,
    );
    expect(fetchedProd.statusCode).toBe(200);
    expect(fetchedProd.json().templateId).toBeNull();
    expect(fetchedProd.json().specifications).toEqual({ resolution: '4mp', 'lens-size': '2-8mm' });
    expect(fetchedProd.json().variants[0].options).toEqual({ 'lens-size': '2-8mm' });

    const fetchedQuote = await req(
      'GET',
      `/api/v1/admin/quotations/${quoteId}`,
      ownerACookie,
      undefined,
      shopAId,
    );
    expect(fetchedQuote.statusCode).toBe(200);
    expect(fetchedQuote.json().items[0].productName).toBe(`Protected Dome ${suffix}`);
    expect(fetchedQuote.json().items[0].quantity).toBe(2);
  });
});
