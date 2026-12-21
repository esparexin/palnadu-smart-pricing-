import { z } from 'zod';
import { MasterDataScopeSchema, MasterDataVisibilitySchema } from './catalogue-taxonomy.js';

export { MasterDataScopeSchema, MasterDataVisibilitySchema };

export const MasterDataEntityTypeSchema = z.enum([
  'brand',
  'category',
  'model',
  'unit',
  'attribute',
]);

export const MasterDataQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    scope: z.enum(['all', 'global', 'shop']).default('all'),
    brandId: z.string().uuid().optional(),
    categoryId: z.string().uuid().optional(),
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .strict();

export const PendingShareItemDtoSchema = z
  .object({
    id: z.string().uuid(),
    entityType: MasterDataEntityTypeSchema,
    name: z.string(),
    slug: z.string(),
    visibility: MasterDataVisibilitySchema,
    canonicalId: z.string().uuid().nullable(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const PendingShareListResponseSchema = z
  .object({
    items: z.array(PendingShareItemDtoSchema),
  })
  .strict();

export const SuperAdminReviewActionSchema = z
  .object({
    action: z.enum(['promote_global', 'link_canonical', 'reject']),
    canonicalId: z.string().uuid().nullable().optional(),
  })
  .strict();

export const SuperAdminReviewResultSchema = z
  .object({
    entityType: MasterDataEntityTypeSchema,
    sourceId: z.string().uuid(),
    visibility: MasterDataVisibilitySchema,
    canonicalId: z.string().uuid().nullable(),
  })
  .strict();

export type MasterDataEntityType = z.infer<typeof MasterDataEntityTypeSchema>;
export type PendingShareItemDto = z.infer<typeof PendingShareItemDtoSchema>;
export type SuperAdminReviewAction = z.infer<typeof SuperAdminReviewActionSchema>;
export type SuperAdminReviewResult = z.infer<typeof SuperAdminReviewResultSchema>;
