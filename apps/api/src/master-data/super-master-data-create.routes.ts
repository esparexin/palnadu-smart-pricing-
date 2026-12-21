import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AdminBrandCreateSchema,
  AdminCategoryCreateSchema,
  ApiErrorResponseSchema,
  BrandResponseSchema,
  CANONICAL_PERMISSIONS,
  CategoryResponseSchema,
  MasterUnitCreateSchema,
  MasterUnitDtoSchema,
} from '@palnadu/contracts';
import {
  createBrand,
  createCategory,
  createMasterUnit,
  findBrandByNormalizedNameOrSlug,
  findCategoryByNormalizedNameOrSlug,
  findMasterUnitBySlug,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { formatBrand, formatCategory } from '../catalogue/catalogue.helpers.js';
import { formatMasterUnit } from './master-data.helpers.js';
import { superMasterDataCatalogCreateRoutes } from './super-master-data-catalog-create.routes.js';
import { superMasterDataMutationsRoutes } from './super-master-data-mutations.routes.js';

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
        .send(
          BrandResponseSchema.parse(
            formatBrand(await createBrand(database.db, null, request.body)),
          ),
        );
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
          .send(
            CategoryResponseSchema.parse(
              formatCategory(await createCategory(database.db, null, request.body)),
            ),
          );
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
        .send(
          MasterUnitDtoSchema.parse(
            formatMasterUnit(await createMasterUnit(database.db, null, request.body)),
          ),
        );
    },
  );

  await rawApp.register(superMasterDataCatalogCreateRoutes, { database });
  await rawApp.register(superMasterDataMutationsRoutes, { database });
};
