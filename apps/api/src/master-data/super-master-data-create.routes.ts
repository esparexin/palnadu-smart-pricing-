import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminBrandCreateSchema,
  AdminCategoryCreateSchema,
  ApiErrorResponseSchema,
  BrandResponseSchema,
  CANONICAL_PERMISSIONS,
  CategoryResponseSchema,
  MasterAttributeCreateSchema,
  MasterAttributeDtoSchema,
  MasterModelCreateSchema,
  MasterModelDtoSchema,
  MasterUnitCreateSchema,
  MasterUnitDtoSchema,
} from '@palnadu/contracts';
import {
  createBrand,
  createCategory,
  createMasterAttribute,
  createMasterModel,
  createMasterUnit,
  findBrandByNormalizedNameOrSlug,
  findCategoryByNormalizedNameOrSlug,
  findMasterAttributeConflict,
  findMasterModelBySlug,
  findMasterUnitBySlug,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { formatBrand, formatCategory } from '../catalogue/catalogue.helpers.js';
import {
  formatMasterAttribute,
  formatMasterModel,
  formatMasterUnit,
} from './master-data.helpers.js';

export const superMasterDataCreateRoutes: FastifyPluginAsync<{
  database: DatabaseClient;
}> = async (rawApp, { database }) => {
  const app = rawApp.withTypeProvider<ZodTypeProvider>();
  const superOnly = [
    requireAdminAuth(database),
    requireAdminPermission(CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE),
  ];

  app.post(
    '/brands',
    {
      preHandler: superOnly,
      schema: {
        body: AdminBrandCreateSchema,
        response: { 201: BrandResponseSchema, 409: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      if (
        await findBrandByNormalizedNameOrSlug(
          database.db,
          null,
          request.body.name,
          request.body.slug,
        )
      ) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_BRAND', 'Global brand already exists', request.id));
      }
      return reply
        .status(201)
        .send(formatBrand(await createBrand(database.db, null, request.body)));
    },
  );

  app.post(
    '/categories',
    {
      preHandler: superOnly,
      schema: {
        body: AdminCategoryCreateSchema,
        response: {
          201: CategoryResponseSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (
        await findCategoryByNormalizedNameOrSlug(
          database.db,
          null,
          request.body.name,
          request.body.slug,
        )
      ) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_CATEGORY', 'Global category already exists', request.id));
      }
      try {
        return reply
          .status(201)
          .send(formatCategory(await createCategory(database.db, null, request.body)));
      } catch (err: unknown) {
        if ((err as { code?: string }).code === 'PARENT_NOT_FOUND') {
          return reply
            .status(404)
            .send(errorResponse('PARENT_NOT_FOUND', (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  app.post(
    '/units',
    {
      preHandler: superOnly,
      schema: {
        body: MasterUnitCreateSchema,
        response: { 201: MasterUnitDtoSchema, 409: ApiErrorResponseSchema },
      },
    },
    async (request, reply) => {
      if (await findMasterUnitBySlug(database.db, null, request.body.slug)) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_UNIT', 'Global unit already exists', request.id));
      }
      return reply
        .status(201)
        .send(formatMasterUnit(await createMasterUnit(database.db, null, request.body)));
    },
  );

  app.post(
    '/models',
    {
      preHandler: superOnly,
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
      if (await findMasterModelBySlug(database.db, null, request.body.slug)) {
        return reply
          .status(409)
          .send(errorResponse('DUPLICATE_MODEL', 'Global model already exists', request.id));
      }
      try {
        return reply
          .status(201)
          .send(formatMasterModel(await createMasterModel(database.db, null, request.body)));
      } catch (err: unknown) {
        const ec = (err as { code?: string }).code;
        if (ec === 'BRAND_NOT_FOUND' || ec === 'CATEGORY_NOT_FOUND') {
          return reply.status(404).send(errorResponse(ec, (err as Error).message, request.id));
        }
        throw err;
      }
    },
  );

  app.post(
    '/attributes',
    {
      preHandler: superOnly,
      schema: {
        body: MasterAttributeCreateSchema,
        response: {
          201: MasterAttributeDtoSchema,
          404: ApiErrorResponseSchema,
          409: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      if (
        await findMasterAttributeConflict(database.db, null, {
          name: request.body.name,
          slug: request.body.slug,
        })
      ) {
        return reply
          .status(409)
          .send(
            errorResponse('DUPLICATE_ATTRIBUTE', 'Global attribute already exists', request.id),
          );
      }
      try {
        return reply
          .status(201)
          .send(
            formatMasterAttribute(await createMasterAttribute(database.db, null, request.body)),
          );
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
};
