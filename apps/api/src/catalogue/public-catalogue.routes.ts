import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  ApiErrorResponseSchema,
  PublicProductDtoSchema,
  PublicProductListResponseSchema,
  PublicProductQuerySchema,
  PublicRecommendationListResponseSchema,
  SlugSchema,
} from '@palnadu/contracts';
import {
  findPublicProductBySlug,
  listPublicProducts,
  listPublicRecommendations,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { resolvePublicShopContext } from '../auth/shop-context.guards.js';
import {
  PUBLIC_CATALOGUE_CACHE_HEADER,
  publicDiscoveryRoutes,
  PublicShopQuerySchema,
  setPublicCacheHeaders,
} from './public-discovery.routes.js';

export { PUBLIC_CATALOGUE_CACHE_HEADER };

export interface PublicCatalogueRouteOptions {
  database: DatabaseClient;
}

const SlugParamSchema = z.object({ slug: SlugSchema }).strict();
const ProductIdOrSlugParamSchema = z.object({ productId: z.string().trim().min(1) }).strict();

export const publicCatalogueRoutes: FastifyPluginAsync<PublicCatalogueRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();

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

  await rawApp.register(publicDiscoveryRoutes, { database });
};
