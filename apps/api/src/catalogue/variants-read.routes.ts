import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiErrorResponseSchema, VariantResponseSchema } from '@palnadu/contracts';
import {
  findProductById,
  findVariantById,
  listVariantsByProductId,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { ProductIdParamSchema, toVariantDto, VariantIdParamSchema } from './catalogue.helpers.js';

export const variantReadRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminRead } = buildCatalogueGuards(database);

  app.get(
    '/products/:productId/variants',
    {
      preHandler: adminRead,
      schema: {
        params: ProductIdParamSchema,
        response: { 200: z.array(VariantResponseSchema), 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { productId } = request.params;
      if (!(await findProductById(database.db, shopId, productId))) {
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));
      }
      const items = await listVariantsByProductId(database.db, shopId, productId);
      return z.array(VariantResponseSchema).parse(items.map(toVariantDto));
    },
  );

  app.get(
    '/products/:productId/variants/:id',
    {
      preHandler: adminRead,
      schema: {
        params: VariantIdParamSchema,
        response: { 200: VariantResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const { productId, id } = request.params;
      const v = await findVariantById(database.db, request.shop!.id, productId, id);
      if (!v)
        return reply
          .status(404)
          .send(errorResponse('VARIANT_NOT_FOUND', 'Variant not found', request.id));
      return toVariantDto(v);
    },
  );
};
