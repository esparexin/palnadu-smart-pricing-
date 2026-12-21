import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminBrandCreateSchema,
  AdminBrandUpdateSchema,
  ApiErrorResponseSchema,
  BrandResponseSchema,
} from '@palnadu/contracts';
import {
  createBrand,
  findBrandById,
  findBrandByNormalizedNameOrSlug,
  updateBrand,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { brandReadDeleteRoutes } from './brands-read.routes.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import { formatAdminBrand, IdParamSchema } from './catalogue.helpers.js';

export interface CatalogueRouteOptions {
  database: DatabaseClient;
}

export const brandsRoutes: FastifyPluginAsync<CatalogueRouteOptions> = async (rawApp, options) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminManage } = buildCatalogueGuards(database);

  // POST /api/v1/admin/brands
  app.post(
    '/brands',
    {
      preHandler: adminManage,
      schema: {
        body: AdminBrandCreateSchema,
        response: {
          201: BrandResponseSchema,
          400: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { name, slug, aliases } = request.body;
      const existing = await findBrandByNormalizedNameOrSlug(database.db, shopId, name, slug);

      if (existing) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_BRAND', 'Brand name or slug already exists', request.id));
      }

      const created = await createBrand(database.db, shopId, { name, slug, aliases });
      bumpCatalogueRevision(shopId, request.log);
      return reply.status(201).send(BrandResponseSchema.parse(formatAdminBrand(created)));
    },
  );

  // PATCH /api/v1/admin/brands/:id
  app.patch(
    '/brands/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: AdminBrandUpdateSchema,
        response: {
          200: BrandResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { id } = request.params;
      const { name, slug, aliases } = request.body;

      const existing = await findBrandById(database.db, shopId, id);
      if (!existing || existing.shopId !== shopId) {
        return reply
          .status(404)
          .send(errorResponse('BRAND_NOT_FOUND', 'Brand not found', request.id));
      }

      if (name || slug) {
        const dup = await findBrandByNormalizedNameOrSlug(database.db, shopId, name, slug, id);
        if (dup) {
          return reply
            .status(409)
            .send(
              errorResponse('DUPLICATE_BRAND', 'Brand name or slug already exists', request.id),
            );
        }
      }

      const updated = await updateBrand(database.db, shopId, id, { name, slug, aliases });
      bumpCatalogueRevision(shopId, request.log);
      return BrandResponseSchema.parse(formatAdminBrand(updated!));
    },
  );

  await rawApp.register(brandReadDeleteRoutes, { database });
};
