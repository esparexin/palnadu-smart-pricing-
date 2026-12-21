import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  MasterAttributeCreateSchema,
  MasterAttributeDtoSchema,
  MasterAttributeListResponseSchema,
  MasterAttributeUpdateSchema,
  MasterDataQuerySchema,
  PERMISSION_GROUPS,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  createMasterAttribute,
  deleteMasterAttribute,
  findMasterAttributeById,
  listMasterAttributes,
  updateMasterAttribute,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { formatMasterAttribute, IdParamSchema } from './master-data.helpers.js';
import { validateAttributeWrite } from './master-attributes.helpers.js';

export const masterAttributesRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_READ),
    requireShopContext(database),
  ];
  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_MANAGE),
    requireShopContext(database),
  ];

  app.get(
    '/attributes',
    {
      preHandler: adminRead,
      schema: {
        querystring: MasterDataQuerySchema,
        response: { 200: MasterAttributeListResponseSchema },
      },
    },
    async (request) => {
      const { items, total } = await listMasterAttributes(
        database.db,
        request.shop!.id,
        request.query,
      );
      return MasterAttributeListResponseSchema.parse({
        items: items.map(formatMasterAttribute),
        total,
      });
    },
  );

  app.post(
    '/attributes',
    {
      preHandler: adminManage,
      schema: {
        body: MasterAttributeCreateSchema,
        response: {
          201: MasterAttributeDtoSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const err = await validateAttributeWrite(
        database.db,
        shopId,
        request.body.slug,
        request.body.conditionalRule,
        { name: request.body.name, slug: request.body.slug },
        request.id,
      );
      if (err) return reply.status(err.status).send(err.error);

      try {
        const created = await createMasterAttribute(database.db, shopId, request.body);
        return reply
          .status(201)
          .send(MasterAttributeDtoSchema.parse(formatMasterAttribute(created)));
      } catch (err: unknown) {
        if ((err as { code?: string }).code === 'UNIT_NOT_FOUND') {
          return reply
            .status(404)
            .send(errorResponse('UNIT_NOT_FOUND', (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  app.patch(
    '/attributes/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: MasterAttributeUpdateSchema,
        response: {
          200: MasterAttributeDtoSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const existing = await findMasterAttributeById(database.db, shopId, request.params.id);
      if (!existing || existing.shopId !== shopId) {
        return reply
          .status(404)
          .send(
            errorResponse('ATTRIBUTE_NOT_FOUND', 'Editable shop attribute not found', request.id),
          );
      }
      const nextSlug = request.body.slug ?? existing.slug;
      const nextRule =
        request.body.conditionalRule !== undefined
          ? request.body.conditionalRule
          : existing.conditionalRule;
      const err = await validateAttributeWrite(
        database.db,
        shopId,
        nextSlug,
        nextRule,
        { name: request.body.name, slug: request.body.slug },
        request.id,
        existing.id,
      );
      if (err) return reply.status(err.status).send(err.error);

      try {
        const updated = await updateMasterAttribute(database.db, shopId, existing.id, request.body);
        return updated
          ? MasterAttributeDtoSchema.parse(formatMasterAttribute(updated))
          : reply
              .status(404)
              .send(errorResponse('ATTRIBUTE_NOT_FOUND', 'Attribute not found', request.id));
      } catch (err: unknown) {
        if ((err as { code?: string }).code === 'UNIT_NOT_FOUND') {
          return reply
            .status(404)
            .send(errorResponse('UNIT_NOT_FOUND', (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  app.delete(
    '/attributes/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        response: { 200: SuccessResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const deleted = await deleteMasterAttribute(database.db, request.shop!.id, request.params.id);
      return deleted
        ? SuccessResponseSchema.parse({ success: true })
        : reply
            .status(404)
            .send(
              errorResponse('ATTRIBUTE_NOT_FOUND', 'Editable shop attribute not found', request.id),
            );
    },
  );
};
