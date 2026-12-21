import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import {
  ApproveCandidateRequestSchema,
  ApproveCandidateResponseSchema,
  IdParamSchema,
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

export const discoveryRoutes: FastifyPluginAsync<DiscoveryRouteOptions> = async (
  rawApp,
  options,
) => {
  const { database, discoveryService = new HybridImageDiscoveryService([]) } = options;

  const adminManage = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_MANAGE),
    requireShopContext(database),
  ];

  // POST /products/:id/images/discover
  rawApp.post('/products/:id/images/discover', { preHandler: adminManage }, async (req, reply) => {
    const shopId = req.shop!.id;
    const params = IdParamSchema.safeParse(req.params);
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
      sku: product.mpn ?? product.barcode ?? product.gtin ?? null,
    });

    const saved = await saveImageCandidates(database.db, discovered);
    return reply
      .status(200)
      .send(ImageCandidateListResponseSchema.parse(saved.map(toCandidateDto)));
  });

  // GET /products/:id/image-candidates
  rawApp.get('/products/:id/image-candidates', { preHandler: adminManage }, async (req, reply) => {
    const shopId = req.shop!.id;
    const params = IdParamSchema.safeParse(req.params);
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
        return reply.status(201).send(
          ApproveCandidateResponseSchema.parse({
            candidate: toCandidateDto(result.candidate),
            image: toImageDto(result.image),
          }),
        );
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
