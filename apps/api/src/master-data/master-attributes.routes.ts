import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  ApiErrorResponseSchema,
  findConditionalRuleCycle,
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
  findMasterAttributeConflict,
  listMasterAttributes,
  updateMasterAttribute,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { formatMasterAttribute, IdParamSchema } from './master-data.helpers.js';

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
      if (request.body.conditionalRule?.dependsOnAttributeSlug === request.body.slug) {
        return reply
          .status(400)
          .send(
            errorResponse(
              'CONDITIONAL_CYCLE',
              'Attribute conditional rule cannot depend on itself',
              request.id,
            ),
          );
      }
      if (request.body.conditionalRule) {
        const existingAttrs = await listMasterAttributes(database.db, shopId, { limit: 100 });
        const cycle = findConditionalRuleCycle([
          ...existingAttrs.items.map((a) => ({ slug: a.slug, conditionalRule: a.conditionalRule })),
          { slug: request.body.slug, conditionalRule: request.body.conditionalRule },
        ]);
        if (cycle) {
          return reply
            .status(400)
            .send(
              errorResponse(
                'CONDITIONAL_CYCLE',
                `Circular conditional rule detected involving "${cycle}"`,
                request.id,
              ),
            );
        }
      }
      if (
        await findMasterAttributeConflict(database.db, shopId, {
          name: request.body.name,
          slug: request.body.slug,
        })
      ) {
        return reply
          .status(409)
          .send(
            errorResponse(
              'DUPLICATE_ATTRIBUTE',
              'Attribute name or slug already exists',
              request.id,
            ),
          );
      }
      try {
        const created = await createMasterAttribute(database.db, shopId, request.body);
        return reply.status(201).send(formatMasterAttribute(created));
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
      if (nextRule) {
        const existingAttrs = await listMasterAttributes(database.db, shopId, { limit: 100 });
        const cycle = findConditionalRuleCycle([
          ...existingAttrs.items
            .filter((a) => a.id !== existing.id)
            .map((a) => ({ slug: a.slug, conditionalRule: a.conditionalRule })),
          { slug: nextSlug, conditionalRule: nextRule },
        ]);
        if (cycle) {
          return reply
            .status(400)
            .send(
              errorResponse(
                'CONDITIONAL_CYCLE',
                `Circular conditional rule detected involving "${cycle}"`,
                request.id,
              ),
            );
        }
      }
      if (
        (request.body.name || request.body.slug) &&
        (await findMasterAttributeConflict(
          database.db,
          shopId,
          { name: request.body.name, slug: request.body.slug },
          existing.id,
        ))
      ) {
        return reply
          .status(409)
          .send(
            errorResponse(
              'DUPLICATE_ATTRIBUTE',
              'Attribute name or slug already exists',
              request.id,
            ),
          );
      }
      try {
        const updated = await updateMasterAttribute(database.db, shopId, existing.id, request.body);
        return updated
          ? formatMasterAttribute(updated)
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
        ? { success: true as const }
        : reply
            .status(404)
            .send(
              errorResponse('ATTRIBUTE_NOT_FOUND', 'Editable shop attribute not found', request.id),
            );
    },
  );
};
