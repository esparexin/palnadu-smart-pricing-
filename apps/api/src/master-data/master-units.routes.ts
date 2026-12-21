import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  MasterDataQuerySchema,
  MasterUnitCreateSchema,
  MasterUnitDtoSchema,
  MasterUnitListResponseSchema,
  MasterUnitUpdateSchema,
  PERMISSION_GROUPS,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  countProductsByUnitId,
  createMasterUnit,
  deleteMasterUnit,
  findMasterUnitById,
  findMasterUnitBySlug,
  listMasterUnits,
  updateMasterUnit,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { formatMasterUnit, IdParamSchema } from './master-data.helpers.js';

export const masterUnitsRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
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
    '/units',
    {
      preHandler: adminRead,
      schema: {
        querystring: MasterDataQuerySchema,
        response: { 200: MasterUnitListResponseSchema },
      },
    },
    async (request) => {
      const { items, total } = await listMasterUnits(database.db, request.shop!.id, request.query);
      return MasterUnitListResponseSchema.parse({ items: items.map(formatMasterUnit), total });
    },
  );

  app.post(
    '/units',
    {
      preHandler: adminManage,
      schema: {
        body: MasterUnitCreateSchema,
        response: { 201: MasterUnitDtoSchema, 409: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      if (await findMasterUnitBySlug(database.db, shopId, request.body.slug)) {
        return reply
          .status(409)
          .send(
            errorResponse('DUPLICATE_UNIT', 'Unit slug already exists in this shop', request.id),
          );
      }
      const created = await createMasterUnit(database.db, shopId, request.body);
      return reply.status(201).send(formatMasterUnit(created));
    },
  );

  app.patch(
    '/units/:id',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: MasterUnitUpdateSchema,
        response: {
          200: MasterUnitDtoSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const shopId = request.shop!.id;
      const existing = await findMasterUnitById(database.db, shopId, request.params.id);
      if (!existing || existing.shopId !== shopId) {
        return reply
          .status(404)
          .send(errorResponse('UNIT_NOT_FOUND', 'Editable shop unit not found', request.id));
      }
      if (
        request.body.slug &&
        (await findMasterUnitBySlug(database.db, shopId, request.body.slug, existing.id))
      ) {
        return reply
          .status(409)
          .send(
            errorResponse('DUPLICATE_UNIT', 'Unit slug already exists in this shop', request.id),
          );
      }
      const updated = await updateMasterUnit(database.db, shopId, existing.id, request.body);
      return updated
        ? formatMasterUnit(updated)
        : reply.status(404).send(errorResponse('UNIT_NOT_FOUND', 'Unit not found', request.id));
    },
  );

  app.delete(
    '/units/:id',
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
      if ((await countProductsByUnitId(database.db, shopId, request.params.id)) > 0) {
        return reply
          .status(409)
          .send(errorResponse('UNIT_IN_USE', 'Unit is referenced by products', request.id));
      }
      const deleted = await deleteMasterUnit(database.db, shopId, request.params.id);
      return deleted
        ? SuccessResponseSchema.parse({ success: true })
        : reply
            .status(404)
            .send(errorResponse('UNIT_NOT_FOUND', 'Editable shop unit not found', request.id));
    },
  );
};
