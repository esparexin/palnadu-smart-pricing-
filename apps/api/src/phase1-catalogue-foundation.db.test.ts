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
  throw new Error('TEST_DATABASE_URL is required for Phase 1 catalogue PostgreSQL tests.');
}

const config = parseServerConfig({
  DATABASE_URL: testDatabaseUrl,
  DB_POOL_MAX: '5',
  LOG_LEVEL: 'silent',
  NODE_ENV: 'test',
  SESSION_SECRET: 'palnadu-phase1-foundation-test-secret-min-32-chars',
});

describe('Phase 1 Multi-Business Foundation & Global Category Preservation (PostgreSQL)', () => {
  let database: DatabaseClient;
  let server: Awaited<ReturnType<typeof buildServer>>;
  let shopAId: string;
  let shopBId: string;
  let ownerACookie: string;
  let ownerBCookie: string;
  let superCookie: string;

  async function loginAs(email: string, permissions: string[]) {
    const password = 'TestPassword123!';
    const user = await provisionAdminUser(database.db, {
      email,
      name: email,
      password,
      permissions,
    });
    const res = await server.inject({
      method: 'POST',
      url: '/api/v1/admin/auth/login',
      headers: { host: 'localhost:3001' },
      payload: { email, password },
    });
    const cookie = res.cookies.find((c) => c.name === SESSION_COOKIE_NAME)!;
    return { user, cookie: `${SESSION_COOKIE_NAME}=${cookie.value}` };
  }

  async function req(
    method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
    url: string,
    cookie: string,
    payload?: Record<string, unknown>,
    shopId?: string,
  ) {
    return await server.inject({
      method,
      url,
      headers: {
        host: 'localhost:3001',
        cookie,
        origin: 'http://localhost:3001',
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

    const suffix = randomUUID().slice(0, 8);
    const ownerA = await loginAs(`p1-a-${suffix}@test.local`, [
      'catalogue:read',
      'catalogue:manage',
      'shop:manage',
    ]);
    const ownerB = await loginAs(`p1-b-${suffix}@test.local`, [
      'catalogue:read',
      'catalogue:manage',
      'shop:manage',
    ]);
    const superAdmin = await loginAs(`p1-super-${suffix}@test.local`, [
      'super_admin:manage',
      'catalogue:read',
      'catalogue:manage',
      'shop:manage',
    ]);
    ownerACookie = ownerA.cookie;
    ownerBCookie = ownerB.cookie;
    superCookie = superAdmin.cookie;

    const createShop = async (cookie: string, name: string, slug: string) => {
      const r = await req('POST', '/api/v1/admin/shops', cookie, {
        name,
        slug,
        acceptTerms: true,
        termsVersion: LEGAL_DOCUMENT_VERSIONS.TERMS,
        privacyVersion: LEGAL_DOCUMENT_VERSIONS.PRIVACY,
      });
      return r.json().id as string;
    };
    shopAId = await createShop(ownerACookie, `CCTV Biz ${suffix}`, `cctv-biz-${suffix}`);
    shopBId = await createShop(ownerBCookie, `PC & CCTV Biz ${suffix}`, `pc-biz-${suffix}`);
    await assignShopMembership(database.db, {
      shopId: shopAId,
      userId: superAdmin.user.id,
      role: 'owner',
    });
  });

  afterAll(async () => {
    await server?.close();
    await database?.close();
  });

  it('preserves global category hierarchy, shop subcategories, tenant isolation, and template bindings alongside shop_enabled_categories', async () => {
    const suffix = randomUUID().slice(0, 6);
    const gParent = await req('POST', '/api/v1/admin/super-master-data/categories', superCookie, {
      name: `Global Root ${suffix}`,
      slug: `global-root-${suffix}`,
    });
    expect(gParent.statusCode).toBe(201);
    const gParentId = gParent.json().id as string;

    const gChild = await req('POST', '/api/v1/admin/super-master-data/categories', superCookie, {
      name: `Global Sub ${suffix}`,
      slug: `global-sub-${suffix}`,
      parentId: gParentId,
    });
    expect(gChild.statusCode).toBe(201);
    expect(gChild.json().parentId).toBe(gParentId);

    // Non-super-admin cannot create global categories
    const forbiddenGlobal = await req(
      'POST',
      '/api/v1/admin/super-master-data/categories',
      ownerACookie,
      {
        name: `Forbidden Global ${suffix}`,
        slug: `forbidden-global-${suffix}`,
      },
    );
    expect(forbiddenGlobal.statusCode).toBe(403);

    // Shop A creates & edits a shop subcategory nested under a Global parent category
    const shopSub = await req(
      'POST',
      '/api/v1/admin/categories',
      ownerACookie,
      { name: `Shop Sub ${suffix}`, slug: `shop-sub-${suffix}`, parentId: gParentId },
      shopAId,
    );
    expect(shopSub.statusCode).toBe(201);
    const shopSubId = shopSub.json().id as string;

    const shopSubEdit = await req(
      'PATCH',
      `/api/v1/admin/categories/${shopSubId}`,
      ownerACookie,
      { name: `Shop Sub Renamed ${suffix}`, parentId: gChild.json().id },
      shopAId,
    );
    expect(shopSubEdit.statusCode).toBe(200);
    expect(shopSubEdit.json().parentId).toBe(gChild.json().id);

    // Shop B cannot edit/delete Shop A categories or Global categories
    expect(
      (
        await req(
          'PATCH',
          `/api/v1/admin/categories/${shopSubId}`,
          ownerBCookie,
          { name: 'Hijack' },
          shopBId,
        )
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await req(
          'PATCH',
          `/api/v1/admin/categories/${gParentId}`,
          ownerACookie,
          { name: 'Edit Global' },
          shopAId,
        )
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await req(
          'DELETE',
          `/api/v1/admin/categories/${gParentId}`,
          ownerACookie,
          undefined,
          shopAId,
        )
      ).statusCode,
    ).toBe(404);

    // Configuring shop_enabled_categories persists domain choices without altering Global categories
    const putEnabled = await req(
      'PUT',
      '/api/v1/admin/categories/enabled',
      ownerACookie,
      { categoryIds: [gParentId, shopSubId] },
      shopAId,
    );
    expect(putEnabled.statusCode).toBe(200);
    expect(putEnabled.json().categoryIds).toHaveLength(2);

    // Cross-shop private category cannot be enabled by Shop B
    expect(
      (
        await req(
          'PUT',
          '/api/v1/admin/categories/enabled',
          ownerBCookie,
          { categoryIds: [shopSubId] },
          shopBId,
        )
      ).statusCode,
    ).toBe(404);

    const listedAfter = await req(
      'GET',
      `/api/v1/admin/categories?limit=100&q=${suffix}`,
      ownerACookie,
      undefined,
      shopAId,
    );
    expect(listedAfter.statusCode).toBe(200);
    const items = listedAfter.json().items as Array<{ id: string; parentId: string | null }>;
    expect(items.some((c) => c.id === gParentId && c.parentId === null)).toBe(true);
    expect(items.some((c) => c.id === gChild.json().id && c.parentId === gParentId)).toBe(true);
    expect(items.some((c) => c.id === shopSubId && c.parentId === gChild.json().id)).toBe(true);
  });

  it('seeds separated CCTV camera/recorder/storage/computer categories & validates multi-business attributes, roles, relationships, aliases, and scoped MPN', async () => {
    const suffix = randomUUID().slice(0, 6);
    const catList = await req(
      'GET',
      '/api/v1/admin/categories?limit=100',
      ownerACookie,
      undefined,
      shopAId,
    );
    const cats = catList.json().items as Array<{
      id: string;
      slug: string;
      parentId: string | null;
    }>;
    const storageRoot = cats.find((c) => c.slug === 'storage-memory');
    const storageSub = cats.find((c) => c.slug === 'storage-hdd-ssd-microsd');
    const camCat = cats.find((c) => c.slug === 'cctv-cameras');
    const recCat = cats.find((c) => c.slug === 'dvr-nvr-xvr');
    const laptopCat = cats.find((c) => c.slug === 'laptops-desktops');
    expect(storageRoot?.id).toBeTruthy();
    expect(storageSub?.parentId).toBe(storageRoot?.id);
    expect(camCat && recCat && laptopCat).toBeTruthy();

    // Verify resolved camera form keeps separated attributes and numeric channels
    const camForm = await req(
      'GET',
      `/api/v1/admin/master-data/product-form?categoryIds=${camCat!.id}`,
      ownerACookie,
      undefined,
      shopAId,
    );
    const camSlugs = (camForm.json().fields as Array<{ slug: string; valueType: string }>).map(
      (f) => [f.slug, f.valueType],
    );
    expect(camSlugs).toContainEqual(['camera-shape', 'select']);
    expect(camSlugs).toContainEqual(['camera-technology', 'select']);
    expect(camSlugs).toContainEqual(['camera-movement', 'select']);
    expect(camSlugs).toContainEqual(['camera-connectivity', 'multi_select']);
    expect(camSlugs).toContainEqual(['ip-rating', 'select']);

    const recForm = await req(
      'GET',
      `/api/v1/admin/master-data/product-form?categoryIds=${recCat!.id}`,
      ownerACookie,
      undefined,
      shopAId,
    );
    const channelsField = (
      recForm.json().fields as Array<{ slug: string; valueType: string; minValue?: number }>
    ).find((f) => f.slug === 'channels');
    expect(channelsField?.valueType).toBe('number');
    expect(channelsField?.minValue).toBe(1);

    // Brand aliases + scoped MPN + productRole + standalone quotation support + extended relationships
    const brandA = (
      await req(
        'POST',
        '/api/v1/admin/brands',
        ownerACookie,
        { name: `Dell ${suffix}`, slug: `dell-${suffix}`, aliases: ['Dell Inc'] },
        shopAId,
      )
    ).json();
    const brandB = (
      await req(
        'POST',
        '/api/v1/admin/brands',
        ownerBCookie,
        { name: `Dell ${suffix}`, slug: `dell-b-${suffix}` },
        shopBId,
      )
    ).json();

    const mainProd = await req(
      'POST',
      '/api/v1/admin/products',
      ownerACookie,
      {
        name: `16ch NVR ${suffix}`,
        slug: `16ch-nvr-${suffix}`,
        brandId: brandA.id,
        categoryIds: [recCat!.id],
        productRole: 'main_product',
        mpn: `NVR-${suffix}`,
        barcode: `123456${suffix}`,
        specifications: { 'recorder-type': 'nvr', channels: 16, 'max-resolution-supported': '4mp' },
        status: 'published',
        images: [{ url: 'https://example.com/nvr.jpg', isPrimary: true }],
      },
      shopAId,
    );
    expect(mainProd.statusCode).toBe(201);

    // Duplicate MPN within same shop+brand returns 409; same MPN in Shop B succeeds
    const dupMpn = await req(
      'POST',
      '/api/v1/admin/products',
      ownerACookie,
      {
        name: `Dup MPN ${suffix}`,
        slug: `dup-mpn-${suffix}`,
        brandId: brandA.id,
        mpn: `nvr-${suffix}`,
      },
      shopAId,
    );
    expect(dupMpn.statusCode).toBe(409);

    const otherShopMpn = await req(
      'POST',
      '/api/v1/admin/products',
      ownerBCookie,
      {
        name: `Shop B MPN ${suffix}`,
        slug: `shopb-mpn-${suffix}`,
        brandId: brandB.id,
        mpn: `NVR-${suffix}`,
      },
      shopBId,
    );
    expect(otherShopMpn.statusCode).toBe(201);

    // Accessory / spare part remains independently quotable & linkable via required_dependency
    const accProd = await req(
      'POST',
      '/api/v1/admin/products',
      ownerACookie,
      {
        name: `4TB Surveillance HDD ${suffix}`,
        slug: `hdd-4tb-${suffix}`,
        categoryIds: [storageRoot!.id],
        productRole: 'spare_part',
        specifications: {
          'storage-capacity': '4tb',
          'storage-interface': 'sata-iii',
          'storage-form-factor': '3-5-inch',
        },
        status: 'published',
        images: [{ url: 'https://example.com/hdd.jpg', isPrimary: true }],
      },
      shopAId,
    );
    expect(accProd.statusCode).toBe(201);
    expect(accProd.json().productRole).toBe('spare_part');

    const relRes = await req(
      'POST',
      `/api/v1/admin/products/${mainProd.json().id}/relationships`,
      ownerACookie,
      { targetProductId: accProd.json().id, relationshipType: 'required_dependency' },
      shopAId,
    );
    expect(relRes.statusCode).toBe(201);
    expect(relRes.json().relationshipType).toBe('required_dependency');
  });
});
