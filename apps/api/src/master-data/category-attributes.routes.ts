import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  CategoryAttributeAssignSchema,
  CategoryAttributeListResponseSchema,
  MasterDataVisibilitySchema,
  PERMISSION_GROUPS,
} from '@palnadu/contracts';
import {
  listCategoryAttributes,
  replaceCategoryAttributes,
  requestShareMasterRecord,
  type DatabaseClient,
} from '@palnadu/persistence';
import { z } from 'zod';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import {
  EntityShareParamSchema,
  formatMasterAttribute,
  IdParamSchema,
} from './master-data.helpers.js';

const ShareResponseSchema = z
  .object({
    id: z.string().uuid(),
    visibility: MasterDataVisibilitySchema,
  })
  .strict();

export const categoryAttributesRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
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
    '/categories/:id/attributes',
    {
      preHandler: adminRead,
      schema: {
        params: IdParamSchema,
        response: { 200: CategoryAttributeListResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const rows = await listCategoryAttributes(database.db, request.shop!.id, request.params.id);
      if (!rows) {
        return reply
          .status(404)
          .send(errorResponse('CATEGORY_NOT_FOUND', 'Category not found', request.id));
      }
      return CategoryAttributeListResponseSchema.parse({
        items: rows.map((r) => ({
          attributeId: r.attribute.id,
          isRequired: r.isRequired,
          sortOrder: r.sortOrder,
          attribute: formatMasterAttribute(r.attribute),
        })),
      });
    },
  );

  app.put(
    '/categories/:id/attributes',
    {
      preHandler: adminManage,
      schema: {
        params: IdParamSchema,
        body: CategoryAttributeAssignSchema,
        response: { 200: CategoryAttributeListResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      try {
        const rows = await replaceCategoryAttributes(
          database.db,
          request.shop!.id,
          request.params.id,
          request.body.items,
        );
        return CategoryAttributeListResponseSchema.parse({
          items: (rows ?? []).map((r) => ({
            attributeId: r.attribute.id,
            isRequired: r.isRequired,
            sortOrder: r.sortOrder,
            attribute: formatMasterAttribute(r.attribute),
          })),
        });
      } catch (err: unknown) {
        const ec = (err as { code?: string }).code;
        if (ec === 'CATEGORY_NOT_FOUND' || ec === 'ATTRIBUTE_NOT_FOUND') {
          return reply.status(404).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  app.post(
    '/:entityType/:id/share',
    {
      preHandler: adminManage,
      schema: {
        params: EntityShareParamSchema,
        response: { 200: ShareResponseSchema, 404: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      const updated = await requestShareMasterRecord(
        database.db,
        request.shop!.id,
        request.params.entityType,
        request.params.id,
      );
      if (!updated) {
        return reply
          .status(404)
          .send(errorResponse('MASTER_DATA_NOT_FOUND', 'Shop master record not found', request.id));
      }
      return {
        id: updated.id,
        visibility: updated.visibility as 'private' | 'shared_pending' | 'approved_global',
      };
    },
  );
};
