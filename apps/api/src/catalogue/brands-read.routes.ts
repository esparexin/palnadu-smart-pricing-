import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  BrandListResponseSchema,
  BrandResponseSchema,
  PaginationQuerySchema,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  countProductsByBrandId,
  deleteBrand,
  findBrandById,
  listBrands,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import { formatAdminBrand, IdParamSchema } from './catalogue.helpers.js';

export const brandReadDeleteRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminManage, adminRead } = buildCatalogueGuards(database);

  // GET /api/v1/admin/brands
  app.get(
    '/brands',
    {
      preHandler: adminRead,
      schema: {
        querystring: PaginationQuerySchema,
        response: { 200: BrandListResponseSchema },
      },
    },
    async (request) => {
      const { limit, offset, q } = request.query;
      const { items, total } = await listBrands(database.db, request.shop!.id, {
        limit,
        offset,
        q,
      });

      return BrandListResponseSchema.parse({
        items: items.map(formatAdminBrand),
        total,
      });
    },
  );

  // GET /api/v1/admin/brands/:id
  app.get(
    '/brands/:id',
    {
      preHandler: adminRead,
      schema: {
        params: IdParamSchema,
        response: { 200: BrandResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const brand = await findBrandById(database.db, request.shop!.id, request.params.id);
      if (!brand) {
        return reply
          .status(404)
          .send(errorResponse('BRAND_NOT_FOUND', 'Brand not found', request.id));
      }
      return formatAdminBrand(brand);
    },
  );

  // DELETE /api/v1/admin/brands/:id
  app.delete(
    '/brands/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        response: {
          200: SuccessResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { id } = request.params;
      const existing = await findBrandById(database.db, shopId, id);
      if (!existing || existing.shopId !== shopId) {
        return reply
          .status(404)
          .send(errorResponse('BRAND_NOT_FOUND', 'Brand not found', request.id));
      }

      const prodCount = await countProductsByBrandId(database.db, shopId, id);
      if (prodCount > 0) {
        return reply
          .status(409)
          .send(
            errorResponse(
              'BRAND_IN_USE',
              'Cannot delete brand with associated products',
              request.id,
            ),
          );
      }

      await deleteBrand(database.db, shopId, id);
      bumpCatalogueRevision(shopId, request.log);
      return SuccessResponseSchema.parse({ success: true });
    },
  );
};
