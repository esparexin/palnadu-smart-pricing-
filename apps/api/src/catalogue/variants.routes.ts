import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminVariantCreateSchema,
  AdminVariantUpdateSchema,
  ApiErrorResponseSchema,
  SuccessResponseSchema,
  VariantResponseSchema,
  type PricingDiscountType,
} from '@palnadu/contracts';
import {
  createVariant,
  deleteVariant,
  findProductById,
  findVariantById,
  findVariantByNormalizedSku,
  updateVariant,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { buildCatalogueGuards } from './catalogue-guards.js';
import { bumpCatalogueRevision } from './catalogue-revision.js';
import {
  mapUniqueConstraintError,
  ProductIdParamSchema,
  toVariantDto,
  VariantIdParamSchema,
} from './catalogue.helpers.js';
import { variantReadRoutes } from './variants-read.routes.js';
import { validateVariantPricingOrError } from './variants.helpers.js';

export interface CatalogueRouteOptions {
  database: DatabaseClient;
}

export const variantsRoutes: FastifyPluginAsync<CatalogueRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const { adminManage } = buildCatalogueGuards(database);

  app.post(
    '/products/:productId/variants',
    {
      preHandler: adminManage,
      schema: {
        params: ProductIdParamSchema,
        body: AdminVariantCreateSchema,
        response: {
          201: VariantResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { productId } = request.params;
      const data = request.body;
      const product = await findProductById(database.db, shopId, productId);
      if (!product)
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));

      if (data.sku && (await findVariantByNormalizedSku(database.db, shopId, data.sku))) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_SKU', 'SKU already exists', request.id));
      }

      const pricingErr = validateVariantPricingOrError(product, data, request.id);
      if (pricingErr) return reply.status(400).send(pricingErr);

      try {
        const created = await createVariant(database.db, shopId, productId, data);
        bumpCatalogueRevision(shopId, request.log);
        return reply.status(201).send(VariantResponseSchema.parse(toVariantDto(created)));
      } catch (err: unknown) {
        const conflict = mapUniqueConstraintError(err, request.id);
        if (conflict) return reply.status(409).send(conflict);
        throw err;
      }
    },
  );

  app.patch(
    '/products/:productId/variants/:id',
    {
      preHandler: adminManage,
      schema: {
        params: VariantIdParamSchema,
        body: AdminVariantUpdateSchema,
        response: {
          200: VariantResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { productId, id } = request.params;
      const data = request.body;
      const product = await findProductById(database.db, shopId, productId);
      if (!product)
        return reply
          .status(404)
          .send(errorResponse('PRODUCT_NOT_FOUND', 'Product not found', request.id));

      const existing = await findVariantById(database.db, shopId, productId, id);
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('VARIANT_NOT_FOUND', 'Variant not found', request.id));

      if (data.sku && (await findVariantByNormalizedSku(database.db, shopId, data.sku, id))) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_SKU', 'SKU already exists', request.id));
      }

      const merged = {
        mrpPaise: data.mrpPaise !== undefined ? data.mrpPaise : existing.mrpPaise,
        offerPricePaise:
          data.offerPricePaise !== undefined ? data.offerPricePaise : existing.offerPricePaise,
        discountType:
          data.discountType !== undefined
            ? data.discountType
            : (existing.discountType as PricingDiscountType | null),
        discountValue:
          data.discountValue !== undefined ? data.discountValue : existing.discountValue,
      };
      const pricingErr = validateVariantPricingOrError(product, merged, request.id);
      if (pricingErr) return reply.status(400).send(pricingErr);

      try {
        const updated = await updateVariant(database.db, shopId, productId, id, data);
        bumpCatalogueRevision(shopId, request.log);
        return VariantResponseSchema.parse(toVariantDto(updated!));
      } catch (err: unknown) {
        const conflict = mapUniqueConstraintError(err, request.id);
        if (conflict) return reply.status(409).send(conflict);
        throw err;
      }
    },
  );

  app.delete(
    '/products/:productId/variants/:id',
    {
      preHandler: adminManage,
      schema: {
        params: VariantIdParamSchema,
        response: { 200: SuccessResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const { productId, id } = request.params;
      const existing = await findVariantById(database.db, shopId, productId, id);
      if (!existing)
        return reply
          .status(404)
          .send(errorResponse('VARIANT_NOT_FOUND', 'Variant not found', request.id));

      await deleteVariant(database.db, shopId, productId, id);
      bumpCatalogueRevision(shopId, request.log);
      return SuccessResponseSchema.parse({ success: true });
    },
  );

  await rawApp.register(variantReadRoutes, { database });
};
