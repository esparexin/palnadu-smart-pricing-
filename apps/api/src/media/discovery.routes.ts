import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import {
  ApproveCandidateRequestSchema,
  ImageCandidateListResponseSchema,
  ImageCandidateResponseSchema,
  PERMISSION_GROUPS,
  SuccessResponseSchema,
  type ImageCandidateResponse,
} from '@palnadu/contracts';
import {
  approveCandidateAndCreateImage,
  findBrandById,
  getCandidateById,
  findProductById,
  HybridImageDiscoveryService,
  listImageCandidates,
  MockDistributorProvider,
  MockManufacturerProvider,
  saveImageCandidates,
  updateCandidateStatus,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse, requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';
import { toImageDto } from '../catalogue/catalogue-formatters.js';

export interface DiscoveryRouteOptions {
  database: DatabaseClient;
  discoveryService?: HybridImageDiscoveryService;
}

const ProductIdParamSchema = z.object({ id: z.string().uuid() }).strict();
const CandidateParamSchema = z
  .object({
    id: z.string().uuid(),
    candidateId: z.string().uuid(),
  })
  .strict();

function toCandidateDto(
  row: Awaited<ReturnType<typeof listImageCandidates>>[number],
): ImageCandidateResponse {
  return ImageCandidateResponseSchema.parse({
    id: row.id,
    productId: row.productId,
    sourceUrl: row.sourceUrl,
    thumbnailUrl: row.thumbnailUrl,
    sourceDomain: row.sourceDomain,
    providerName: row.providerName,
    sourceType: row.sourceType,
    matchConfidence: row.matchConfidence,
    modelMatched: row.modelMatched,
    licenceType: row.licenceType,
    attributionText: row.attributionText,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

function createDefaultDiscoveryService(): HybridImageDiscoveryService {
  return new HybridImageDiscoveryService([
    new MockManufacturerProvider([
      {
        brand: 'CP Plus',
        model: 'CP-UNC-TA41ZL4-MDS',
        imageUrl:
          'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=800&auto=format&fit=crop&q=80',
        attribution: 'Official CP Plus Product Catalog 2026',
      },
      {
        brand: 'Hikvision',
        model: 'DS-2CD2143G2-I',
        imageUrl:
          'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=800&auto=format&fit=crop&q=80',
        attribution: 'Hikvision Official Media Asset',
      },
      {
        brand: 'Dahua',
        model: 'DH-IPC-HDBW2431R-ZS',
        imageUrl:
          'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=800&auto=format&fit=crop&q=80',
        attribution: 'Dahua Technology Catalog',
      },
    ]),
    new MockDistributorProvider([
      {
        brand: 'CP Plus',
        model: 'CP-UNC-TA41ZL4',
        imageUrl:
          'https://images.unsplash.com/photo-1557597774-9d273605dfa9?w=800&auto=format&fit=crop&q=80',
        distributor: 'Palnadu Distribution Network',
      },
      {
        brand: 'Hikvision',
        model: 'DS-2CD2143G2',
        imageUrl:
          'https://images.unsplash.com/photo-1582139329536-e7284fece509?w=800&auto=format&fit=crop&q=80',
        distributor: 'Andhra Security Systems',
      },
    ]),
  ]);
}

export const discoveryRoutes: FastifyPluginAsync<DiscoveryRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database, discoveryService = createDefaultDiscoveryService() } = options;

  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_MANAGE),
    requireShopContext(database),
  ];

  // POST /products/:id/images/discover
  rawApp.post('/products/:id/images/discover', { preHandler: adminManage }, async (req, reply) => {
    const shopId = req.shop!.id;
    const params = ProductIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return reply.status(400).send(errorResponse('BAD_REQUEST', 'Invalid product ID', req.id));
    }
    const productId = params.data.id;

    const product = await findProductById(database.db, shopId, productId);
    if (!product) {
      return reply.status(404).send(errorResponse('NOT_FOUND', 'Product not found', req.id));
    }

    let brandName: string | null = null;
    if (product.brandId) {
      const brand = await findBrandById(database.db, shopId, product.brandId);
      if (brand) brandName = brand.name;
    }

    const discovered = await discoveryService.discover({
      productId,
      brandName,
      model: product.model,
      productName: product.name,
    });

    const saved = await saveImageCandidates(database.db, discovered);
    return reply
      .status(200)
      .send(ImageCandidateListResponseSchema.parse(saved.map(toCandidateDto)));
  });

  // GET /products/:id/image-candidates
  rawApp.get('/products/:id/image-candidates', { preHandler: adminManage }, async (req, reply) => {
    const shopId = req.shop!.id;
    const params = ProductIdParamSchema.safeParse(req.params);
    if (!params.success) {
      return reply.status(400).send(errorResponse('BAD_REQUEST', 'Invalid product ID', req.id));
    }
    if (!(await findProductById(database.db, shopId, params.data.id))) {
      return reply.status(404).send(errorResponse('NOT_FOUND', 'Product not found', req.id));
    }
    const candidates = await listImageCandidates(database.db, shopId, params.data.id);
    return reply
      .status(200)
      .send(ImageCandidateListResponseSchema.parse(candidates.map(toCandidateDto)));
  });

  // POST /products/:id/image-candidates/:candidateId/approve
  rawApp.post(
    '/products/:id/image-candidates/:candidateId/approve',
    { preHandler: adminManage },
    async (req, reply) => {
      const shopId = req.shop!.id;
      const params = CandidateParamSchema.safeParse(req.params);
      if (!params.success) {
        return reply.status(400).send(errorResponse('BAD_REQUEST', 'Invalid parameters', req.id));
      }
      const body = ApproveCandidateRequestSchema.safeParse(req.body ?? {});
      if (!body.success) {
        return reply.status(400).send(errorResponse('VALIDATION_ERROR', 'Invalid body', req.id));
      }

      const candidate = await getCandidateById(database.db, shopId, params.data.candidateId);
      if (!candidate || candidate.productId !== params.data.id) {
        return reply.status(404).send(errorResponse('NOT_FOUND', 'Candidate not found', req.id));
      }

      try {
        const result = await database.db.transaction((tx) =>
          approveCandidateAndCreateImage(tx, shopId, params.data.candidateId, body.data),
        );
        return reply.status(201).send({
          candidate: toCandidateDto(result.candidate),
          image: toImageDto(result.image),
        });
      } catch (err: unknown) {
        const ec = (err as { code?: string })?.code;
        if (ec === 'IMAGE_LIMIT_EXCEEDED') {
          return reply
            .status(400)
            .send(errorResponse('IMAGE_LIMIT_EXCEEDED', (err as Error).message, req.id));
        }
        throw err;
      }
    },
  );

  // POST /products/:id/image-candidates/:candidateId/reject
  rawApp.post(
    '/products/:id/image-candidates/:candidateId/reject',
    { preHandler: adminManage },
    async (req, reply) => {
      const shopId = req.shop!.id;
      const params = CandidateParamSchema.safeParse(req.params);
      if (!params.success) {
        return reply.status(400).send(errorResponse('BAD_REQUEST', 'Invalid parameters', req.id));
      }
      const candidate = await getCandidateById(database.db, shopId, params.data.candidateId);
      if (!candidate || candidate.productId !== params.data.id) {
        return reply.status(404).send(errorResponse('NOT_FOUND', 'Candidate not found', req.id));
      }

      await updateCandidateStatus(database.db, shopId, params.data.candidateId, 'rejected');
      return reply.status(200).send(SuccessResponseSchema.parse({ success: true }));
    },
  );
};
