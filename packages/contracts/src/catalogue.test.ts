import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  AdminBrandCreateSchema,
  AdminCategoryCreateSchema,
  AdminProductCreateSchema,
  PublicProductDtoSchema,
  PublicProductListResponseSchema,
  PublicProductQuerySchema,
  PublicRecommendationItemSchema,
  ProductRoleSchema,
  ProductRelationshipTypeSchema,
  ShopEnabledCategoriesUpdateSchema,
  SlugSchema,
  slugify,
  validateSlug,
} from './catalogue.js';
import { parseStorefrontCatalogueRouteState } from './catalogue-route-state.js';
import {
  encodeSpecFilters,
  parseSpecFilters,
  PublicCatalogueFacetsResponseSchema,
  PublicFacetQuerySchema,
  toggleSpecFilterValue,
} from './catalogue-facets.js';
import { CategoryAttributeAssignSchema } from './master-data.js';
import {
  formatAttributeOptionsCsv,
  nullToUndefined,
  omitUndefined,
  parseAttributeOptionsCsv,
} from './master-data-helpers.js';

describe('Catalogue Contracts (packages/contracts)', () => {
  it('validates URL-safe lowercase slugs and rejects invalid formats', () => {
    expect(SlugSchema.parse('cctv-cameras')).toBe('cctv-cameras');
    expect(SlugSchema.parse('hikvision-4mp-bullet')).toBe('hikvision-4mp-bullet');
    expect(SlugSchema.parse('dvr-16ch-4k')).toBe('dvr-16ch-4k');

    expect(() => SlugSchema.parse('CCTV_Cameras')).toThrow();
    expect(() => SlugSchema.parse('cameras with spaces')).toThrow();
    expect(() => SlugSchema.parse('-leading-hyphen')).toThrow();
    expect(() => SlugSchema.parse('trailing-hyphen-')).toThrow();
    expect(() => SlugSchema.parse('double--hyphens')).toThrow();
    expect(() => SlugSchema.parse('')).toThrow();
    expect(slugify('  CCTV Cameras & DVR (4K)  ')).toBe('cctv-cameras-dvr-4k');
    expect(slugify('Hello___World--Test')).toBe('hello-world-test');
  });

  it('validates brand and category creation schemas', () => {
    const brand = AdminBrandCreateSchema.parse({
      name: 'Hikvision',
      slug: 'hikvision',
    });
    expect(brand.name).toBe('Hikvision');

    const parentCategoryId = randomUUID();
    const category = AdminCategoryCreateSchema.parse({
      name: 'IP Cameras',
      slug: 'ip-cameras',
      parentId: parentCategoryId,
    });
    expect(category.parentId).toBe(parentCategoryId);
  });

  it('validates admin product creation with base pricing and variants', () => {
    const product = AdminProductCreateSchema.parse({
      name: '4MP AcuSense Bullet Camera',
      slug: '4mp-acusense-bullet-camera',
      brandId: randomUUID(),
      categoryIds: [randomUUID()],
      model: 'DS-2CD2043G2-I',
      unit: 'piece',
      mrpPaise: 850000,
      offerPricePaise: 680000,
      discountType: 'fixed',
      discountValue: 30000,
      variants: [
        {
          sku: 'HIK-4MP-28MM',
          model: 'DS-2CD2043G2-I-2.8MM',
          options: { lens: '2.8mm' },
          mrpPaise: 850000,
          offerPricePaise: 680000,
        },
      ],
      images: [
        {
          url: 'https://example.com/images/cam-front.webp',
          altText: 'Front angle view of 4MP bullet camera',
          isPrimary: true,
          rightsStatus: 'manual_upload',
        },
      ],
    });

    expect(product.name).toBe('4MP AcuSense Bullet Camera');
    expect(product.variants).toHaveLength(1);
    expect(product.variants[0]?.sku).toBe('HIK-4MP-28MM');
  });

  it('ensures PublicProductDtoSchema strictly strips/rejects any private pricing fields', () => {
    const validPublicProduct = {
      id: randomUUID(),
      slug: '4mp-acusense-bullet-camera',
      name: '4MP AcuSense Bullet Camera',
      model: 'DS-2CD2043G2-I',
      description: 'Outdoor AcuSense fixed bullet network camera',
      unit: 'piece',
      specifications: { resolution: '4MP', irRangeMeters: 40 },
      brand: { id: randomUUID(), name: 'Hikvision', slug: 'hikvision' },
      categories: [{ id: randomUUID(), name: 'IP Cameras', slug: 'ip-cameras' }],
      variants: [
        {
          id: randomUUID(),
          sku: 'HIK-4MP-28MM',
          model: 'DS-2CD2043G2-I-2.8MM',
          options: { lens: '2.8mm' },
        },
      ],
      images: [
        {
          url: 'https://example.com/images/cam-front.webp',
          altText: 'Front angle view',
          isPrimary: true,
        },
      ],
    };

    const parsed = PublicProductDtoSchema.parse(validPublicProduct);
    expect(parsed.id).toBe(validPublicProduct.id);
    expect((parsed as Record<string, unknown>).mrpPaise).toBeUndefined();
    expect((parsed as Record<string, unknown>).offerPricePaise).toBeUndefined();
    expect((parsed as Record<string, unknown>).discountValue).toBeUndefined();

    // Strict schema must reject unexpected pricing fields
    expect(() =>
      PublicProductDtoSchema.parse({
        ...validPublicProduct,
        mrpPaise: 850000,
      }),
    ).toThrow();

    expect(() =>
      PublicProductDtoSchema.parse({
        ...validPublicProduct,
        offerPricePaise: 680000,
      }),
    ).toThrow();
  });

  it('validates public product listing query and response contracts', () => {
    const query = PublicProductQuerySchema.parse({
      limit: '20',
      offset: '0',
      q: 'camera',
      brandSlug: 'hikvision',
      categorySlug: 'ip-cameras',
    });
    expect(query.limit).toBe(20);
    expect(query.offset).toBe(0);
    expect(query.q).toBe('camera');

    const listResponse = PublicProductListResponseSchema.parse({
      items: [],
      total: 0,
    });
    expect(listResponse.items).toEqual([]);
    expect(listResponse.total).toBe(0);
  });

  it('parses, serializes, toggles, and validates dynamic spec filter facets cleanly', () => {
    const encoded = encodeSpecFilters({
      resolution: ['4mp', '2-4mp'],
      'camera-connectivity': ['ethernet-ip'],
    });
    expect(encoded).toBe('camera-connectivity=ethernet-ip;resolution=2-4mp,4mp');
    expect(parseSpecFilters(encoded)).toEqual({
      'camera-connectivity': ['ethernet-ip'],
      resolution: ['2-4mp', '4mp'],
    });
    expect(parseSpecFilters('__proto__=bad;resolution=4mp;empty=')).toEqual({
      resolution: ['4mp'],
    });
    expect(toggleSpecFilterValue({ resolution: ['4mp'] }, 'resolution', '4mp')).toEqual({});
    expect(toggleSpecFilterValue({}, 'Resolution', '4mp')).toEqual({ resolution: ['4mp'] });

    const q = PublicProductQuerySchema.parse({ specs: encoded, categorySlug: 'cctv-cameras' });
    expect(q.specs).toBe(encoded);

    const facetQ = PublicFacetQuerySchema.parse({ specs: encoded, brandSlug: 'cpplus' });
    expect(facetQ.brandSlug).toBe('cpplus');

    const facets = PublicCatalogueFacetsResponseSchema.parse({
      attributes: [
        {
          slug: 'resolution',
          name: 'Resolution',
          valueType: 'select',
          unitSymbol: null,
          sortOrder: 0,
          values: [{ value: '4mp', label: '4MP', count: 2 }],
        },
      ],
    });
    expect(facets.attributes[0]?.values[0]?.count).toBe(2);

    expect(parseStorefrontCatalogueRouteState(new URLSearchParams(''))).toMatchObject({
      isListing: false,
      viewAll: false,
      q: '',
      category: '',
      brand: '',
    });
    expect(
      parseStorefrontCatalogueRouteState({ q: '   ', category: 'BAD SLUG!', sort: 'price_asc' })
        .isListing,
    ).toBe(false);
    expect(parseStorefrontCatalogueRouteState({ view: 'all', sort: 'newest', page: '2' })).toEqual({
      isListing: true,
      viewAll: true,
      q: '',
      category: '',
      brand: '',
      specs: '',
      sort: 'newest',
      page: 2,
    });
  });

  it('validates public recommendation item contract without pricing', () => {
    const item = PublicRecommendationItemSchema.parse({
      relationshipType: 'complementary',
      product: {
        id: randomUUID(),
        slug: 'junction-box',
        name: 'Weatherproof Junction Box',
        model: 'JB-101',
        description: 'Mounting junction box',
        unit: 'piece',
        specifications: {},
        brand: null,
        categories: [],
        variants: [],
        images: [],
      },
      notes: 'Recommended for dome camera installation',
    });
    expect(item.relationshipType).toBe('complementary');
    expect(item.product.name).toBe('Weatherproof Junction Box');
  });

  describe('Product Image Limits (2–8)', () => {
    const baseProduct = {
      name: 'Test Camera',
      slug: 'test-camera',
      unit: 'piece',
      mrpPaise: 100000,
      offerPricePaise: 80000,
    };

    const makeImages = (count: number) =>
      Array.from({ length: count }, (_, i) => ({
        url: `https://example.com/images/img-${i + 1}.webp`,
        altText: `Image ${i + 1}`,
        isPrimary: i === 0,
        rightsStatus: 'manual_upload' as const,
      }));

    it('rejects published product with 0 images', () => {
      expect(() =>
        AdminProductCreateSchema.parse({
          ...baseProduct,
          status: 'published',
          images: [],
        }),
      ).toThrow(/between 1 and 8 images/);
    });

    it('accepts published product with 1 image', () => {
      const parsed = AdminProductCreateSchema.parse({
        ...baseProduct,
        status: 'published',
        images: makeImages(1),
      });
      expect(parsed.images).toHaveLength(1);
      expect(parsed.status).toBe('published');
    });

    it('accepts published product with 2 images', () => {
      const parsed = AdminProductCreateSchema.parse({
        ...baseProduct,
        status: 'published',
        images: makeImages(2),
      });
      expect(parsed.images).toHaveLength(2);
      expect(parsed.status).toBe('published');
    });

    it('accepts product with 8 images', () => {
      const parsed = AdminProductCreateSchema.parse({
        ...baseProduct,
        status: 'published',
        images: makeImages(8),
      });
      expect(parsed.images).toHaveLength(8);
    });

    it('rejects product with 9 images (exceeds max 8)', () => {
      expect(() =>
        AdminProductCreateSchema.parse({
          ...baseProduct,
          status: 'draft',
          images: makeImages(9),
        }),
      ).toThrow(/more than 8 images/);
    });

    it('accepts draft product with 0 or 1 image', () => {
      const draftZero = AdminProductCreateSchema.parse({
        ...baseProduct,
        status: 'draft',
        images: [],
      });
      expect(draftZero.images).toHaveLength(0);

      const draftOne = AdminProductCreateSchema.parse({
        ...baseProduct,
        status: 'draft',
        images: makeImages(1),
      });
      expect(draftOne.images).toHaveLength(1);
    });
  });

  it('provides SSOT slug validation, attribute option CSV helpers, duplicate guard, and undefined stripping', () => {
    expect(validateSlug('dahua')).toBeNull();
    expect(validateSlug('Bad Slug')).toBeTruthy();

    const parsedOptions = parseAttributeOptionsCsv('2MP, 4MP, 2mp, , 8MP');
    expect(parsedOptions).toEqual([
      { value: '2mp', label: '2MP' },
      { value: '4mp', label: '4MP' },
      { value: '8mp', label: '8MP' },
    ]);
    expect(formatAttributeOptionsCsv(parsedOptions)).toBe('2MP, 4MP, 8MP');

    expect(omitUndefined({ a: 1, b: undefined, c: null })).toEqual({ a: 1, c: null });
    expect(nullToUndefined(null)).toBeUndefined();
    expect(nullToUndefined(undefined)).toBeUndefined();
    expect(nullToUndefined(false)).toBe(false);
    expect(omitUndefined({ a: nullToUndefined(null), b: 'ok' })).toEqual({ b: 'ok' });

    const attrId = randomUUID();
    expect(() =>
      CategoryAttributeAssignSchema.parse({
        items: [
          { attributeId: attrId, isRequired: true, sortOrder: 0 },
          { attributeId: attrId, isRequired: false, sortOrder: 1 },
        ],
      }),
    ).toThrow(/Duplicate attributes/);
  });

  it('validates multi-business roles, relationships, identifiers, and shop-enabled categories', () => {
    expect(ProductRoleSchema.options).toEqual([
      'main_product',
      'accessory',
      'component',
      'spare_part',
      'consumable',
    ]);
    expect(ProductRelationshipTypeSchema.options).toContain('required_dependency');
    expect(ProductRelationshipTypeSchema.options).toContain('installation_requirement');

    const catA = randomUUID();
    expect(ShopEnabledCategoriesUpdateSchema.parse({ categoryIds: [catA] }).categoryIds).toEqual([
      catA,
    ]);
    expect(() => ShopEnabledCategoriesUpdateSchema.parse({ categoryIds: [catA, catA] })).toThrow();

    const parsed = AdminProductCreateSchema.parse({
      name: 'WD Purple 4TB Surveillance HDD',
      slug: 'wd-purple-4tb',
      productRole: 'component',
      mpn: 'WD42EJRX',
      barcode: '718037885919',
      gtin: '00718037885919',
      variants: [{ sku: 'WD-4TB', mpn: 'WD42EJRX-V1' }],
    });
    expect(parsed.productRole).toBe('component');
    expect(parsed.gtin).toBe('00718037885919');
    expect(() =>
      AdminProductCreateSchema.parse({ name: 'Bad GTIN', slug: 'bad-gtin', gtin: '123' }),
    ).toThrow(/GTIN/);
  });
});
