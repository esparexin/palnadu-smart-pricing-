import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { SlugSchema } from '@palnadu/contracts';
import {
  findGuestQuotationById,
  isQuotationIssued,
  renderQuotationPdf,
  type DatabaseClient,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { requirePublicGuestContext, setPrivateGuestHeaders } from './guest-session.helpers.js';

export const GuestIdParamSchema = z.object({ id: z.string().uuid() }).strict();
export const PublicShopQuerySchema = z.object({ shopSlug: SlugSchema.optional() }).strict();

export const guestQuotationPdfRoutes: FastifyPluginAsync<{ database: DatabaseClient }> = async (
  rawApp,
  { database },
) => {
  rawApp.get('/guest/quotations/:id/pdf', async (request, reply) => {
    setPrivateGuestHeaders(reply);
    const parsedParams = GuestIdParamSchema.safeParse(request.params);
    if (!parsedParams.success) {
      return reply
        .status(400)
        .send(errorResponse('VALIDATION_ERROR', 'Invalid quotation ID', request.id));
    }
    const parsedQuery = PublicShopQuerySchema.safeParse(request.query ?? {});
    if (!parsedQuery.success) {
      return reply
        .status(400)
        .send(errorResponse('INVALID_SHOP_SLUG', 'Invalid shop slug parameter', request.id));
    }
    const ctx = await requirePublicGuestContext(
      request,
      reply,
      database,
      parsedQuery.data.shopSlug,
    );
    if (!ctx) return;
    const detail = await findGuestQuotationById(
      database.db,
      ctx.shop.id,
      ctx.session,
      parsedParams.data.id,
    );
    if (!detail) {
      return reply
        .status(404)
        .send(errorResponse('QUOTATION_NOT_FOUND', 'Quotation not found', request.id));
    }
    if (!isQuotationIssued(detail.status) || !detail.issuedDocument) {
      return reply
        .status(409)
        .send(
          errorResponse(
            'QUOTATION_NOT_ISSUED',
            'Official PDF is available only after quotation issuance',
            request.id,
          ),
        );
    }

    const pdfBuffer = renderQuotationPdf(detail.issuedDocument);
    const safeRef = detail.referenceNumber.replace(/[^A-Za-z0-9_-]/g, '');
    return reply
      .header('Content-Type', 'application/pdf')
      .header('Content-Disposition', `attachment; filename="Quotation-${safeRef}.pdf"`)
      .header('Cache-Control', 'private, no-store')
      .send(pdfBuffer);
  });
};
