import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ApiErrorResponseSchema,
  BrandResponseSchema,
  CategoryResponseSchema,
  PublicCatalogueFacetsResponseSchema,
  PublicFacetQuerySchema,
  PublicShopListResponseSchema,
  PublicShopProfileSchema,
  PublicShopQuerySchema,
  SlugSchema,
} from '@palnadu/contracts';
import {
  listActivePublicShopsForSitemap,
  listPublicBrands,
  listPublicCatalogueFacets,
  listPublicCategories,
  type DatabaseClient,
} from '@palnadu/persistence';
import { resolvePublicShopContext } from '../auth/shop-context.guards.js';
import { getCatalogueRevision } from './catalogue-revision.js';
import { formatBrand, formatCategory } from './catalogue.helpers.js';

const OptionalSearchQuerySchema = z
  .object({ q: z.string().trim().optional(), shopSlug: SlugSchema.optional() })
  .strict();

export const PUBLIC_CATALOGUE_CACHE_HEADER =
  'public, max-age=60, s-maxage=86400, stale-while-revalidate=604800';

export function setPublicCacheHeaders(reply: FastifyReply, shopId: string, shopSlug: string): void {
  reply.header('Cache-Control', PUBLIC_CATALOGUE_CACHE_HEADER);
  reply.header('Vary', 'x-shop-slug');
  reply.header('X-Catalogue-Revision', getCatalogueRevision(shopId));
  reply.header('X-Shop-Slug', shopSlug);
}

export const publicDiscoveryRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();

  app.get(
    '/categories',
    {
      schema: {
        querystring: OptionalSearchQuerySchema,
        response: {
          200: z.array(CategoryResponseSchema),
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shop = await resolvePublicShopContext(database, request, reply, request.query.shopSlug);
      if (!shop) return;
      setPublicCacheHeaders(reply, shop.id, shop.slug);
      const items = await listPublicCategories(database.db, shop.id, { q: request.query.q });
      return z.array(CategoryResponseSchema).parse(items.map(formatCategory));
    },
  );

  app.get(
    '/brands',
    {
      schema: {
        querystring: OptionalSearchQuerySchema,
        response: {
          200: z.array(BrandResponseSchema),
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shop = await resolvePublicShopContext(database, request, reply, request.query.shopSlug);
      if (!shop) return;
      setPublicCacheHeaders(reply, shop.id, shop.slug);
      const items = await listPublicBrands(database.db, shop.id, { q: request.query.q });
      return z.array(BrandResponseSchema).parse(items.map(formatBrand));
    },
  );

  app.get(
    '/facets',
    {
      schema: {
        querystring: PublicFacetQuerySchema,
        response: {
          200: PublicCatalogueFacetsResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shop = await resolvePublicShopContext(database, request, reply, request.query.shopSlug);
      if (!shop) return;
      setPublicCacheHeaders(reply, shop.id, shop.slug);
      return PublicCatalogueFacetsResponseSchema.parse(
        await listPublicCatalogueFacets(database.db, shop.id, request.query),
      );
    },
  );

  app.get(
    '/shop',
    {
      schema: {
        querystring: PublicShopQuerySchema,
        response: {
          200: PublicShopProfileSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shop = await resolvePublicShopContext(database, request, reply, request.query.shopSlug);
      if (!shop) return;
      setPublicCacheHeaders(reply, shop.id, shop.slug);
      return PublicShopProfileSchema.parse(shop);
    },
  );

  app.get(
    '/shops',
    {
      schema: { response: { 200: PublicShopListResponseSchema } },
    },
    async (_request, reply) => {
      reply.header('Cache-Control', PUBLIC_CATALOGUE_CACHE_HEADER);
      const items = await listActivePublicShopsForSitemap(database.db);
      return PublicShopListResponseSchema.parse({ items });
    },
  );
};
