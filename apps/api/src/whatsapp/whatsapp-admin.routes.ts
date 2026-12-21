import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import type { DatabaseClient } from '@palnadu/persistence';
import {
  ApiErrorResponseSchema,
  PaginationQuerySchema,
  PERMISSION_GROUPS,
  SendWhatsAppMessageRequestSchema,
  UpdateWhatsAppConfigRequestSchema,
  WhatsAppConfigSchema,
  WhatsAppMessageListItemSchema,
  WhatsAppOptOutListItemSchema,
  WhatsAppSendMessageResponseSchema,
} from '@palnadu/contracts';
import {
  getWhatsAppConfig,
  listWhatsAppMessages,
  listWhatsAppOptOuts,
  sendMetaWhatsAppMessage,
  updateWhatsAppConfig,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';
import { requireAdminAuth, requireAdminPermission } from '../auth/auth.plugin.js';

export interface WhatsAppAdminRoutesOptions {
  database: DatabaseClient;
}

export const whatsappAdminRoutes: FastifyPluginAsync<WhatsAppAdminRoutesOptions> = async (
  rawApp,
  options,
) => {
  const { database } = options;
  const app = rawApp.withTypeProvider<ZodTypeProvider>();

  const adminRead = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.SETTINGS_READ),
  ];
  const adminWrite = [
    requireAdminAuth(database),
    requireAdminPermission(...PERMISSION_GROUPS.SETTINGS_MANAGE),
  ];

  const getBaseUrl = (req: { headers: Record<string, string | string[] | undefined> }) => {
    const proto = req.headers['x-forwarded-proto'] || 'http';
    const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
    return `${proto}://${host}`;
  };

  // Get Config
  app.get(
    '/whatsapp/config',
    { preHandler: adminRead, schema: { response: { 200: WhatsAppConfigSchema } } },
    async (request, reply) => {
      const baseUrl = getBaseUrl(request);
      const data = await getWhatsAppConfig(database.db, baseUrl);
      return reply.send(WhatsAppConfigSchema.parse(data));
    },
  );

  // Update Config
  app.patch(
    '/whatsapp/config',
    {
      preHandler: adminWrite,
      schema: {
        body: UpdateWhatsAppConfigRequestSchema,
        response: { 200: WhatsAppConfigSchema },
      },
    },
    async (request, reply) => {
      const baseUrl = getBaseUrl(request);
      const updated = await updateWhatsAppConfig(database.db, request.body, baseUrl);
      return reply.send(WhatsAppConfigSchema.parse(updated));
    },
  );

  // List Messages
  app.get(
    '/whatsapp/messages',
    {
      preHandler: adminRead,
      schema: {
        querystring: PaginationQuerySchema,
        response: { 200: z.array(WhatsAppMessageListItemSchema) },
      },
    },
    async (request, reply) => {
      const { limit, offset } = request.query;
      const items = await listWhatsAppMessages(database.db, limit, offset);
      return reply.send(z.array(WhatsAppMessageListItemSchema).parse(items));
    },
  );

  // List Opt-Outs
  app.get(
    '/whatsapp/opt-outs',
    {
      preHandler: adminRead,
      schema: { response: { 200: z.array(WhatsAppOptOutListItemSchema) } },
    },
    async (_request, reply) => {
      const items = await listWhatsAppOptOuts(database.db);
      return reply.send(z.array(WhatsAppOptOutListItemSchema).parse(items));
    },
  );

  // Send Outbound Message
  app.post(
    '/whatsapp/messages',
    {
      preHandler: adminWrite,
      schema: {
        body: SendWhatsAppMessageRequestSchema,
        response: {
          201: WhatsAppSendMessageResponseSchema,
          400: ApiErrorResponseSchema,
        },
      },
    },
    async (request, reply) => {
      const { to, type, text, templateName, templateLanguage } = request.body;

      const result = await sendMetaWhatsAppMessage(database.db, {
        to,
        type,
        text,
        templateName,
        templateLanguage,
      });

      if (!result.success) {
        if (result.error?.includes('opted out')) {
          return reply
            .status(400)
            .send(
              errorResponse(
                'RECIPIENT_OPTED_OUT',
                'Recipient has opted out of WhatsApp messages.',
                request.id,
              ),
            );
        }

        return reply
          .status(400)
          .send(
            errorResponse(
              'WHATSAPP_SEND_FAILED',
              result.error || 'Failed to send WhatsApp message.',
              request.id,
            ),
          );
      }

      return reply.status(201).send(
        WhatsAppSendMessageResponseSchema.parse({
          success: true,
          wamid: result.wamid,
          status: result.status,
        }),
      );
    },
  );
};
