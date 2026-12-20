import { z } from 'zod';

export const PaginationQuerySchema = z
  .object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
    q: z.string().trim().max(100).optional(),
  })
  .strict();

export const IdParamSchema = z.object({ id: z.string().uuid() }).strict();
export const SuccessResponseSchema = z.object({ success: z.literal(true) }).strict();

export type IdParam = z.infer<typeof IdParamSchema>;
export type PaginationQuery = z.infer<typeof PaginationQuerySchema>;
export type SuccessResponse = z.infer<typeof SuccessResponseSchema>;
