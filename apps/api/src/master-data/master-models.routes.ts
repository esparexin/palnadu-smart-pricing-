import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  MasterDataQuerySchema,
  MasterModelCreateSchema,
  MasterModelDtoSchema,
  MasterModelListResponseSchema,
  MasterModelUpdateSchema,
  PERMISSION_GROUPS,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  countProductsByModelId,
  createMasterModel,
  deleteMasterModel,
  findMasterModelById,
  findMasterModelBySlug,
  listMasterModels,
  updateMasterModel,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { formatMasterModel, IdParamSchema } from './master-data.helpers.js';

export const masterModelsRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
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
    '/models',
    {
      preHandler: adminRead,
      schema: {
        querystring: MasterDataQuerySchema,
        response: { 200: MasterModelListResponseSchema },
      },
    },
    async (request) => {
      const { items, total } = await listMasterModels(database.db, request.shop!.id, request.query);
      return MasterModelListResponseSchema.parse({ items: items.map(formatMasterModel), total });
    },
  );

  app.post(
    '/models',
    {
      preHandler: adminManage,
      schema: {
        body: MasterModelCreateSchema,
        response: {
          201: MasterModelDtoSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      if (await findMasterModelBySlug(database.db, shopId, request.body.slug)) {
        return reply
          .status(409)
          .send(
            errorResponse('DUPLICATE_MODEL', 'Model slug already exists in this shop', request.id),
          );
      }
      try {
        const created = await createMasterModel(database.db, shopId, request.body);
        return reply.status(201).send(formatMasterModel(created));
      } catch (err: unknown) {
        const ec = (err as { code?: string }).code;
        if (ec === 'BRAND_NOT_FOUND' || ec === 'CATEGORY_NOT_FOUND') {
          return reply.status(404).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  app.patch(
    '/models/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: MasterModelUpdateSchema,
        response: {
          200: MasterModelDtoSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const existing = await findMasterModelById(database.db, shopId, request.params.id);
      if (!existing || existing.shopId !== shopId) {
        return reply
          .status(404)
          .send(errorResponse('MODEL_NOT_FOUND', 'Editable shop model not found', request.id));
      }
      if (
        request.body.slug &&
        (await findMasterModelBySlug(database.db, shopId, request.body.slug, existing.id))
      ) {
        return reply
          .status(409)
          .send(
            errorResponse('DUPLICATE_MODEL', 'Model slug already exists in this shop', request.id),
          );
      }
      try {
        const updated = await updateMasterModel(database.db, shopId, existing.id, request.body);
        return updated
          ? formatMasterModel(updated)
          : reply.status(404).send(errorResponse('MODEL_NOT_FOUND', 'Model not found', request.id));
      } catch (err: unknown) {
        const ec = (err as { code?: string }).code;
        if (ec === 'BRAND_NOT_FOUND' || ec === 'CATEGORY_NOT_FOUND') {
          return reply.status(404).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  app.delete(
    '/models/:id',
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
      if ((await countProductsByModelId(database.db, shopId, request.params.id)) > 0) {
        return reply
          .status(409)
          .send(errorResponse('MODEL_IN_USE', 'Model is referenced by products', request.id));
      }
      const deleted = await deleteMasterModel(database.db, shopId, request.params.id);
      return deleted
        ? SuccessResponseSchema.parse({ success: true })
        : reply
            .status(404)
            .send(errorResponse('MODEL_NOT_FOUND', 'Editable shop model not found', request.id));
    },
  );
};
