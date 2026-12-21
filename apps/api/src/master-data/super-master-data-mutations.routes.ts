import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminCategoryUpdateSchema,
  ApiErrorResponseSchema,
  CANONICAL_PERMISSIONS,
  CategoryAttributeAssignSchema,
  CategoryAttributeListResponseSchema,
  CategoryResponseSchema,
  SuccessResponseSchema,
} from '@palnadu/contracts';
import {
  assertNoCategoryCycle,
  deleteCategory,
  findCategoryByNormalizedNameOrSlug,
  findGlobalCategoryById,
  inspectCategoryDependencies,
  replaceCategoryAttributes,
  updateCategory,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { formatAdminCategory, IdParamSchema } from '../catalogue/catalogue.helpers.js';
import { formatMasterAttribute } from './master-data.helpers.js';

export const superMasterDataMutationsRoutes: FastifyPluginAsync<{
  database: DatabaseClient;
}> = async (rawApp, { database }) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const superOnly = [
    requireAdminAuth(database),
    requireAdminPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE),
  ];

  app.patch(
    '/categories/:id',
    {
      preHandler: superOnly,
      schema: {
        params: IdParamSchema,
        body: AdminCategoryUpdateSchema,
        response: {
          200: CategoryResponseSchema,
          400: ApiErrorResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { id } = request.params;
      const { name, slug, parentId, description, imageUrl, displayOrder, status } = request.body;

      return database.db.transaction(async (tx) => {
        const existing = await findGlobalCategoryById(tx, id);
        if (!existing) {
          return reply
            .status(404)
            .send(errorResponse('CATEGORY_NOT_FOUND', 'Global category not found', request.id));
        }

        if (parentId !== undefined && parentId !== null) {
          try {
            await assertNoCategoryCycle(tx, null, id, parentId);
          } catch (err: unknown) {
            const errWithCode = err as { code?: string; message?: string };
            const codeStatus = errWithCode.code === 'PARENT_NOT_FOUND' ? 404 : 400;
            return reply
              .status(codeStatus)
              .send(
                errorResponse(
                  errWithCode.code || 'CYCLE_DETECTED',
                  errWithCode.message || 'Invalid global category parent',
                  request.id,
                ),
              );
          }
        }

        if (name || slug) {
          const dup = await findCategoryByNormalizedNameOrSlug(tx, null, name, slug, id);
          if (dup) {
            return reply
              .status(409)
              .send(
                errorResponse(
                  'DUPLICATE_CATEGORY',
                  'Global category name or slug exists',
                  request.id,
                ),
              );
          }
        }

        const updated = await updateCategory(tx, null, id, {
          name,
          slug,
          parentId,
          description,
          imageUrl,
          displayOrder,
          status,
        });
        return formatAdminCategory(updated!);
      });
    },
  );

  app.delete(
    '/categories/:id',
    {
      preHandler: superOnly,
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
      const { id } = request.params;
      const existing = await findGlobalCategoryById(database.db, id);
      if (!existing) {
        return reply
          .status(404)
          .send(errorResponse('CATEGORY_NOT_FOUND', 'Global category not found', request.id));
      }

      const deps = await inspectCategoryDependencies(database.db, null, id);
      if (deps.subcategories > 0) {
        return reply
          .status(409)
          .send(
            errorResponse(
              'CATEGORY_HAS_CHILDREN',
              'Cannot delete global category with subcategories',
              request.id,
            ),
          );
      }
      if (
        deps.products > 0 ||
        deps.templateAssignments > 0 ||
        deps.categoryAttributes > 0 ||
        deps.masterModels > 0 ||
        deps.shopEnablements > 0
      ) {
        return reply
          .status(409)
          .send(
            errorResponse(
              'CATEGORY_IN_USE',
              'Cannot delete global category referenced by shops, products, templates, attributes, or models',
              request.id,
            ),
          );
      }

      await deleteCategory(database.db, null, id);
      return SuccessResponseSchema.parse({ success: true });
    },
  );

  app.put(
    '/categories/:id/attributes',
    {
      preHandler: superOnly,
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
          null,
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
};
