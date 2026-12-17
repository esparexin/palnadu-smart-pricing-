import type { FastifyPluginAsync, FastifyReply } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ApiErrorResponseSchema,
  BrandResponseSchema,
  CategoryResponseSchema,
  PublicProductDtoSchema,
  PublicProductListResponseSchema,
  PublicProductQuerySchema,
  PublicRecommendationListResponseSchema,
  PublicShopListResponseSchema,
  PublicShopProfileSchema,
  SlugSchema,
} from '@palnadu/contracts';
import {
  findPublicProductBySlug,
  listActivePublicShopsForSitemap,
  listPublicBrands,
  listPublicCategories,
  listPublicProducts,
  listPublicRecommendations,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { resolvePublicShopContext } from '../auth/shop-context.guards.js';
import { getCatalogueRevision } from './catalogue-revision.js';
import { formatBrand, formatCategory } from './catalogue.helpers.js';

export interface PublicCatalogueRouteOptions {
  database: DatabaseClient;
}

const SlugParamSchema = z.object({ slug: SlugSchema }).strict();
const ProductIdOrSlugParamSchema = z.object({ productId: z.string().trim().min(1) }).strict();
const PublicShopQuerySchema = z.object({ shopSlug: SlugSchema.optional() }).strict();
const OptionalSearchQuerySchema = z
  .object({ q: z.string().trim().optional(), shopSlug: SlugSchema.optional() })
  .strict();

export const PUBLIC_CATALOGUE_CACHE_HEADER =
  'public, max-age=60, s-maxage=86400, stale-while-revalidate=604800';

function setPublicCacheHeaders(reply: FastifyReply, shopId: string, shopSlug: string): void {
  reply.header('Cache-Control', PUBLIC_CATALOGUE_CACHE_HEADER);
  reply.header('Vary', 'x-shop-slug');
  reply.header('X-Catalogue-Revision', getCatalogueRevision(shopId));
  reply.header('X-Shop-Slug', shopSlug);
}

export const publicCatalogueRoutes: FastifyPluginAsync<PublicCatalogueRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();

  // GET /products - List published products
  app.get(
    '/products',
    {
      schema: {
        querystring: PublicProductQuerySchema,
        response: {
          200: PublicProductListResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shop = await resolvePublicShopContext(database, request, reply, request.query.shopSlug);
      if (!shop) return;
      setPublicCacheHeaders(reply, shop.id, shop.slug);
      return PublicProductListResponseSchema.parse(
        await listPublicProducts(database.db, shop.id, request.query),
      );
    },
  );

  // GET /products/:slug - Retrieve single published product by slug
  app.get(
    '/products/:slug',
    {
      schema: {
        params: SlugParamSchema,
        querystring: PublicShopQuerySchema,
        response: {
          200: PublicProductDtoSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shop = await resolvePublicShopContext(database, request, reply, request.query.shopSlug);
      if (!shop) return;
      const product = await findPublicProductBySlug(database.db, shop.id, request.params.slug);
      if (!product) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }
      setPublicCacheHeaders(reply, shop.id, shop.slug);
      return PublicProductDtoSchema.parse(product);
    },
  );

  // GET /products/:productId/recommendations - Recommendations for a published product
  app.get(
    '/products/:productId/recommendations',
    {
      schema: {
        params: ProductIdOrSlugParamSchema,
        querystring: PublicShopQuerySchema,
        response: {
          200: PublicRecommendationListResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shop = await resolvePublicShopContext(database, request, reply, request.query.shopSlug);
      if (!shop) return;
      const recommendations = await listPublicRecommendations(
        database.db,
        shop.id,
        request.params.productId,
      );
      if (recommendations === null) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }
      setPublicCacheHeaders(reply, shop.id, shop.slug);
      return PublicRecommendationListResponseSchema.parse(recommendations);
    },
  );

  // GET /categories - List public categories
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

  // GET /brands - List public brands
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

  // GET /shop - Retrieve active shop public branding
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

  // GET /shops - List active shops with published products for sitemap discovery
  app.get(
    '/shops',
    {
      schema: {
        response: {
          200: PublicShopListResponseSchema,
        },
      },
    },
    async (_request, reply) => {
      reply.header('Cache-Control', PUBLIC_CATALOGUE_CACHE_HEADER);
      const items = await listActivePublicShopsForSitemap(database.db);
      return PublicShopListResponseSchema.parse({ items });
    },
  );
};
