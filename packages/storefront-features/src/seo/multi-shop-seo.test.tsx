import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PublicProductDto, PublicShopProfile } from '@palnadu/contracts';
import { sitemap } from './catalogue';
import { homeMetadata } from './home';
import { productMetadata } from './product';
import { organization } from './schema';
import { metadataFor, robots } from './site';

const origin = 'https://quotes.example.test';
const defaultShop: PublicShopProfile = {
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'palnadu-default',
  name: 'Palnadu Smart Pricing',
  isDefault: true,
  tradingName: 'Palnadu Hardware',
  registeredAddress: 'Main Road, Guntur',
  contactEmail: 'sales@palnadu.test',
  contactPhone: '+91 90000 00001',
  websiteUrl: 'https://palnadu.test',
  logoUrl: 'https://cdn.example.test/palnadu.png',
};

const secondaryShop: PublicShopProfile = {
  id: '00000000-0000-4000-8000-000000000002',
  slug: 'cctv-hub',
  name: 'CCTV Hub Pvt Ltd',
  isDefault: false,
  tradingName: 'CCTV Hub',
  registeredAddress: 'MG Road, Vijayawada',
  contactEmail: 'info@cctvhub.test',
  contactPhone: '+91 90000 00002',
  websiteUrl: 'https://cctvhub.test',
  logoUrl: null,
};

const sampleProduct: PublicProductDto = {
  id: '00000000-0000-4000-8000-000000000099',
  slug: 'bullet-cam-4mp',
  name: '4MP Bullet Camera',
  unit: 'pc',
  images: [],
  categories: [],
  variants: [],
  specifications: {},
  description: 'Weatherproof outdoor camera',
  brand: null,
  model: 'BLT-400',
};

const fetchMock = vi.fn();
const jsonResponse = (data: unknown) => fetchMock.mockResolvedValueOnce(Response.json(data));

describe('Multi-shop SEO, canonicals, sitemap, and duplicate-index guard', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('PUBLIC_APP_URL', origin);
    vi.stubEnv('API_INTERNAL_URL', 'http://127.0.0.1:3001');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('prevents indexing across duplicate storefront deployments when STOREFRONT_INDEXABLE=false', () => {
    vi.stubEnv('STOREFRONT_INDEXABLE', 'false');
    expect(robots()).toEqual({ rules: { userAgent: '*', disallow: '/' } });
    expect(metadataFor('/s/cctv-hub', 'CCTV Hub', 'Desc', undefined, secondaryShop).robots).toEqual(
      {
        index: false,
        follow: false,
      },
    );
  });

  it('generates shop-specific metadata, social cards, and Organization JSON-LD without exposing private info', async () => {
    jsonResponse(secondaryShop);
    jsonResponse([
      {
        id: '00000000-0000-4000-8000-000000000050',
        name: 'Cameras',
        slug: 'cameras',
        parentId: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: '00000000-0000-4000-8000-000000000051',
        name: 'Recorders',
        slug: 'recorders',
        parentId: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    jsonResponse({ items: [sampleProduct], total: 1 });

    const meta = await homeMetadata({
      params: Promise.resolve({ shopSlug: 'cctv-hub' }),
      searchParams: Promise.resolve({}),
    });
    expect(meta.title).toBe('CCTV Hub | CCTV Hub');
    expect(meta.robots).toEqual({ index: true, follow: true });
    expect(meta.alternates?.canonical).toBe(`${origin}/s/cctv-hub`);
    expect(meta.openGraph?.images).toEqual([`${origin}/social-card?shopSlug=cctv-hub`]);

    jsonResponse(secondaryShop);
    jsonResponse([
      {
        id: '00000000-0000-4000-8000-000000000050',
        name: 'Cameras',
        slug: 'cameras',
        parentId: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    jsonResponse({ items: [sampleProduct], total: 1 });
    jsonResponse({ items: [sampleProduct], total: 1 });
    const filteredMeta = await homeMetadata({
      params: Promise.resolve({ shopSlug: 'cctv-hub' }),
      searchParams: Promise.resolve({ category: 'cameras', sort: 'newest' }),
    });
    expect(filteredMeta.title).toBe('Cameras | CCTV Hub');
    expect(filteredMeta.robots).toEqual({ index: false, follow: false });

    jsonResponse(sampleProduct);
    jsonResponse(secondaryShop);
    const pMeta = await productMetadata({
      params: Promise.resolve({ shopSlug: 'cctv-hub', slug: 'bullet-cam-4mp' }),
    });
    expect(pMeta.title).toBe('4MP Bullet Camera | CCTV Hub');
    expect(pMeta.alternates?.canonical).toBe(`${origin}/s/cctv-hub/products/bullet-cam-4mp`);

    expect(organization(origin, secondaryShop)).toMatchObject({
      '@type': 'LocalBusiness',
      name: 'CCTV Hub',
      url: `${origin}/s/cctv-hub`,
      telephone: '+91 90000 00002',
      email: 'info@cctvhub.test',
    });
  });

  it('canonicalizes /s/<defaultSlug> to its dedicated storefront URL and marks empty shops noindex', async () => {
    jsonResponse(defaultShop);
    jsonResponse([]);
    jsonResponse({ items: [], total: 0 });
    const emptyMeta = await homeMetadata({
      params: Promise.resolve({ shopSlug: 'palnadu-default' }),
      searchParams: Promise.resolve({}),
    });
    expect(emptyMeta.title).toBe('Palnadu Hardware | Palnadu Hardware');
    expect(emptyMeta.alternates?.canonical).toBe(`${origin}/s/palnadu-default`);
    expect(emptyMeta.robots).toEqual({ index: false, follow: false });
  });

  it('includes active secondary shops in sitemap while excluding default duplicate paths', async () => {
    jsonResponse([]);
    jsonResponse({ items: [sampleProduct], total: 1 });
    jsonResponse({
      items: [
        {
          slug: 'palnadu-default',
          name: 'Palnadu',
          isDefault: true,
          updatedAt: '2026-01-01T00:00:00Z',
        },
        { slug: 'cctv-hub', name: 'CCTV Hub', isDefault: false, updatedAt: '2026-01-01T00:00:00Z' },
      ],
    });
    jsonResponse([]);
    jsonResponse({ items: [{ ...sampleProduct, slug: 'nvr-8ch' }], total: 1 });

    const entries = await sitemap();
    expect(entries.map((entry) => entry.url)).toEqual([
      `${origin}/`,
      `${origin}/products/bullet-cam-4mp`,
      `${origin}/s/cctv-hub`,
      `${origin}/s/cctv-hub/products/nvr-8ch`,
    ]);
  });
});
