import { randomUUID } from 'node:crypto';
import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { describe, expect, it, vi } from 'vitest';
import type { DbExecutor } from './client.js';
import { DEFAULT_SHOP_ID } from './shops.schema.js';
import {
  findPublicProductBySlug,
  listPublicBrands,
  listPublicCategories,
  listPublicProducts,
} from './public-catalogue.js';
import { buildSpecValueMatchCondition } from './public-catalogue-filters.js';
import { listPublicCatalogueFacets } from './public-facets.js';

describe('Public Catalogue Persistence Queries', () => {
  describe('listPublicProducts', () => {
    it('executes select query with published filter and search term', async () => {
      const mockProduct = {
        id: randomUUID(),
        brandId: randomUUID(),
        name: '4MP AcuSense Network Dome Camera',
        slug: '4mp-acusense-dome-camera',
        model: 'DS-2CD2143G2-I',
        description: 'Fixed dome network camera with deep learning capabilities',
        unit: 'piece',
        specifications: { resolution: '4MP', lens: '2.8mm' },
        status: 'published',
        mrpPaise: 850000,
        offerPricePaise: 680000,
        discountType: 'percentage',
        discountValue: 20,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockBrand = {
        id: mockProduct.brandId,
        name: 'Hikvision',
        slug: 'hikvision',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const mockImage = {
        id: randomUUID(),
        productId: mockProduct.id,
        variantId: null,
        url: 'https://images.example.com/hikvision-1.jpg',
        altText: 'Hikvision AcuSense Dome Front',
        sortOrder: 0,
        isPrimary: true,
        rightsStatus: 'verified_commercial',
        createdAt: new Date(),
      };

      // Mock hydration by providing Promise-compatible chaining
      const queryChain = {
        where: vi.fn().mockImplementation(() => {
          const res = [mockBrand];
          return Object.assign(Promise.resolve(res), {
            orderBy: () => Promise.resolve([mockImage]),
            limit: (n?: number) => {
              if (n === 1) return Promise.resolve([{ categoriesConfigured: false }]);
              return {
                offset: () => ({
                  orderBy: () => Promise.resolve([mockProduct]),
                }),
              };
            },
          });
        }),
        innerJoin: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue(Promise.resolve([])),
        }),
        orderBy: vi.fn().mockReturnValue(Promise.resolve([mockImage])),
      };

      const flexibleDb = {
        select: vi.fn().mockImplementation((fields?: unknown) => {
          if (fields && typeof fields === 'object' && 'categoriesConfigured' in fields) {
            return {
              from: () => ({
                where: () => ({
                  limit: () => Promise.resolve([{ categoriesConfigured: false }]),
                }),
              }),
            };
          }
          if (fields && typeof fields === 'object' && 'count' in fields) {
            return {
              from: () => ({
                where: () => Promise.resolve([{ count: 1 }]),
              }),
            };
          }
          return {
            from: () => queryChain,
          };
        }),
      } as unknown as DbExecutor;

      const result = await listPublicProducts(flexibleDb, DEFAULT_SHOP_ID, {
        limit: 12,
        offset: 0,
        q: 'DS-2CD2143G2-I',
      });

      expect(result.total).toBe(1);
      expect(result.items).toHaveLength(1);
      expect(result.items[0].name).toBe(mockProduct.name);
      expect(result.items[0].model).toBe('DS-2CD2143G2-I');
      // Price confidentiality verification: zero price fields in PublicProductDto
      expect((result.items[0] as unknown as Record<string, unknown>).mrpPaise).toBeUndefined();
      expect(
        (result.items[0] as unknown as Record<string, unknown>).offerPricePaise,
      ).toBeUndefined();
    });

    it('returns empty result when no published products match', async () => {
      const mockDb = {
        select: vi.fn().mockImplementation((fields?: unknown) => {
          if (fields && typeof fields === 'object' && 'categoriesConfigured' in fields) {
            return {
              from: () => ({
                where: () => ({
                  limit: () => Promise.resolve([{ categoriesConfigured: false }]),
                }),
              }),
            };
          }
          if (fields && typeof fields === 'object' && 'count' in fields) {
            return {
              from: () => ({
                where: () => Promise.resolve([{ count: 0 }]),
              }),
            };
          }
          return {
            from: () => ({
              where: () => ({
                limit: () => ({
                  offset: () => ({
                    orderBy: () => Promise.resolve([]),
                  }),
                }),
              }),
            }),
          };
        }),
      } as unknown as DbExecutor;

      const result = await listPublicProducts(mockDb, DEFAULT_SHOP_ID, {
        limit: 12,
        offset: 0,
        q: 'nonexistent-model',
      });

      expect(result.total).toBe(0);
      expect(result.items).toEqual([]);
    });

    it('includes descendant categories under parent categorySlug and categoryId with shop/global isolation', async () => {
      const capturedWhere: SQL[] = [];
      const mockDb = {
        select: vi.fn().mockImplementation((fields?: unknown) => {
          if (fields && typeof fields === 'object' && 'categoriesConfigured' in fields) {
            return {
              from: () => ({
                where: () => ({
                  limit: () => Promise.resolve([{ categoriesConfigured: false }]),
                }),
              }),
            };
          }
          if (fields && typeof fields === 'object' && 'count' in fields) {
            return { from: () => ({ where: () => Promise.resolve([{ count: 0 }]) }) };
          }
          return {
            from: () => ({
              where: (expr: SQL) => {
                capturedWhere.push(expr);
                return {
                  limit: () => ({
                    offset: () => ({
                      orderBy: () => Promise.resolve([]),
                    }),
                  }),
                };
              },
            }),
          };
        }),
      } as unknown as DbExecutor;

      const parentId = randomUUID();
      await listPublicProducts(mockDb, DEFAULT_SHOP_ID, {
        limit: 12,
        offset: 0,
        categorySlug: 'cctv-cameras',
      });
      await listPublicProducts(mockDb, DEFAULT_SHOP_ID, {
        limit: 12,
        offset: 0,
        categoryId: parentId,
      });

      const dialect = new PgDialect();
      const slugQuery = dialect.sqlToQuery(capturedWhere[0]!);
      expect(slugQuery.sql).toContain('WITH RECURSIVE target_categories AS');
      expect(slugQuery.sql).toContain('INNER JOIN target_categories tc ON child.parent_id = tc.id');
      expect(slugQuery.sql).toContain('"products"."shop_id" = $1');
      expect(slugQuery.sql).toContain('"products"."status" = $2');
      expect(slugQuery.sql).toContain('"categories"."scope" = \'global\'');
      expect(slugQuery.params).toContain('cctv-cameras');
      expect(slugQuery.params).toContain(DEFAULT_SHOP_ID);
      expect(slugQuery.params).toContain('published');

      const idQuery = dialect.sqlToQuery(capturedWhere[1]!);
      expect(idQuery.sql).toContain('WITH RECURSIVE target_categories AS');
      expect(idQuery.sql).toContain('"categories"."id" = $');
      expect(idQuery.params).toContain(parentId);
      expect(idQuery.params).toContain(DEFAULT_SHOP_ID);
    });
  });

  describe('findPublicProductBySlug', () => {
    it('returns null when product is not published', async () => {
      const mockDb = {
        select: () => ({
          from: () => ({
            where: () => ({
              limit: () => Promise.resolve([]),
            }),
          }),
        }),
      } as unknown as DbExecutor;

      const result = await findPublicProductBySlug(mockDb, DEFAULT_SHOP_ID, 'draft-product');
      expect(result).toBeNull();
    });
  });

  describe('listPublicCategories', () => {
    it('queries categories filtered by published product existence', async () => {
      const mockCategories = [
        {
          id: randomUUID(),
          name: 'CCTV & Surveillance',
          slug: 'cctv-surveillance',
          parentId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const mockDb = {
        select: (fields?: Record<string, unknown>) => ({
          from: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve(
                  fields && 'categoriesConfigured' in fields
                    ? [{ categoriesConfigured: false }]
                    : [],
                ),
              orderBy: () => Promise.resolve(mockCategories),
            }),
          }),
        }),
      } as unknown as DbExecutor;

      const result = await listPublicCategories(mockDb, DEFAULT_SHOP_ID);
      expect(result).toEqual(mockCategories);
    });
  });

  describe('listPublicBrands', () => {
    it('queries brands filtered by published product existence', async () => {
      const mockBrands = [
        {
          id: randomUUID(),
          name: 'Hikvision',
          slug: 'hikvision',
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      const mockDb = {
        select: (fields?: Record<string, unknown>) => ({
          from: () => ({
            where: () => ({
              limit: () =>
                Promise.resolve(
                  fields && 'categoriesConfigured' in fields
                    ? [{ categoriesConfigured: false }]
                    : [],
                ),
              orderBy: () => Promise.resolve(mockBrands),
            }),
          }),
        }),
      } as unknown as DbExecutor;

      const result = await listPublicBrands(mockDb, DEFAULT_SHOP_ID);
      expect(result).toEqual(mockBrands);
    });
  });

  describe('Technical Attribute Spec Filters & Facets', () => {
    it('builds parameterized JSONB containment spec filter SQL supporting scalar, numeric, and array values', () => {
      const dialect = new PgDialect();
      const cond = buildSpecValueMatchCondition(DEFAULT_SHOP_ID, 'resolution', ['4mp', '2-4mp']);
      const query = dialect.sqlToQuery(cond);
      expect(query.sql).toContain('@>');
      expect(query.sql).toContain('jsonb_build_object');
      expect(query.sql).toContain('jsonb_build_array');
      expect(query.params).toContain('resolution');
      expect(query.params).toContain('4mp');
      expect(query.params).toContain('2-4mp');
    });

    it('derives disjunctive facet counts from matching products and excludes noisy singletons/deprecated keys', async () => {
      const mockProducts = [
        {
          id: 'p1',
          specifications: {
            resolution: '4mp',
            'camera-shape': 'dome',
            'power-supply': '12v-dc',
            warranty: '`',
          },
        },
        {
          id: 'p2',
          specifications: {
            resolution: '2mp',
            'camera-shape': 'dome',
          },
        },
      ];

      const mockDb = {
        select: vi.fn().mockImplementation((fields?: Record<string, unknown>) => ({
          from: () => ({
            where: () => {
              if (fields && 'options' in fields) return Promise.resolve([]);
              return {
                limit: () =>
                  Promise.resolve(
                    fields && 'categoriesConfigured' in fields
                      ? [{ categoriesConfigured: false }]
                      : [],
                  ),
                orderBy: () => {
                  if (fields && 'specifications' in fields) return Promise.resolve(mockProducts);
                  return Promise.resolve([]);
                },
              };
            },
          }),
        })),
      } as unknown as DbExecutor;

      const facets = await listPublicCatalogueFacets(mockDb, DEFAULT_SHOP_ID, {
        specs: 'resolution=4mp',
      });

      const resFacet = facets.attributes.find((a) => a.slug === 'resolution');
      expect(resFacet?.values.map((v) => ({ value: v.value, count: v.count }))).toEqual([
        { value: '2mp', count: 1 },
        { value: '4mp', count: 1 },
      ]);
      // camera-shape is identical ("dome") across both products and unselected -> omitted
      expect(facets.attributes.find((a) => a.slug === 'camera-shape')).toBeUndefined();
      // deprecated camera key & punctuation warranty excluded
      expect(facets.attributes.find((a) => a.slug === 'power-supply')).toBeUndefined();
      expect(facets.attributes.find((a) => a.slug === 'warranty')).toBeUndefined();
    });

    it('passes deterministic sort column sets including unique id tie-breaker to orderBy', async () => {
      const capturedOrderArgs: unknown[][] = [];
      const mockDb = {
        select: vi.fn().mockImplementation((fields?: Record<string, unknown>) => ({
          from: () => ({
            where: () => ({
              limit: () => {
                if (fields && 'categoriesConfigured' in fields) {
                  return Promise.resolve([{ categoriesConfigured: false }]);
                }
                return {
                  offset: () => ({
                    orderBy: (...args: unknown[]) => {
                      capturedOrderArgs.push(args);
                      return Promise.resolve([]);
                    },
                  }),
                };
              },
            }),
          }),
        })),
      } as unknown as DbExecutor;

      await listPublicProducts(mockDb, DEFAULT_SHOP_ID, { limit: 12, offset: 0, sort: 'newest' });
      await listPublicProducts(mockDb, DEFAULT_SHOP_ID, {
        limit: 12,
        offset: 0,
        sort: 'name_desc',
      });
      await listPublicProducts(mockDb, DEFAULT_SHOP_ID, { limit: 12, offset: 0, sort: 'name_asc' });

      expect(capturedOrderArgs[0]).toHaveLength(3);
      expect(capturedOrderArgs[1]).toHaveLength(2);
      expect(capturedOrderArgs[2]).toHaveLength(2);
    });
  });
});
