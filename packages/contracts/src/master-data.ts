import { z } from 'zod';
import { MasterDataScopeSchema, MasterDataVisibilitySchema, SlugSchema } from './catalogue.js';

export { MasterDataScopeSchema, MasterDataVisibilitySchema } from './catalogue.js';
export const MasterDataEntityTypeSchema = z.enum([
  'brand',
  'category',
  'model',
  'unit',
  'attribute',
]);
export const MasterAttributeValueTypeSchema = z.enum([
  'text',
  'number',
  'boolean',
  'select',
  'multi_select',
]);

export const MasterAttributeOptionSchema = z
  .object({
    value: z.string().trim().min(1).max(100),
    label: z.string().trim().min(1).max(100),
  })
  .strict();

export const MasterConditionalRuleSchema = z
  .object({
    dependsOnAttributeSlug: SlugSchema,
    operator: z.enum(['eq', 'neq', 'in']),
    value: z.union([z.string().max(100), z.array(z.string().max(100)).min(1).max(20)]),
  })
  .strict();

export const MasterUnitCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    symbol: z.string().trim().min(1).max(20),
    slug: SlugSchema,
  })
  .strict();

export const MasterUnitUpdateSchema = MasterUnitCreateSchema.partial();

export const MasterUnitDtoSchema = z
  .object({
    id: z.string().uuid(),
    shopId: z.string().uuid().nullable(),
    scope: MasterDataScopeSchema,
    visibility: MasterDataVisibilitySchema,
    canonicalId: z.string().uuid().nullable(),
    name: z.string(),
    symbol: z.string(),
    slug: z.string(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const MasterUnitListResponseSchema = z
  .object({
    items: z.array(MasterUnitDtoSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const MasterModelCreateSchema = z
  .object({
    brandId: z.string().uuid().nullable().optional(),
    categoryId: z.string().uuid().nullable().optional(),
    name: z.string().trim().min(1).max(120),
    slug: SlugSchema,
    modelNumber: z.string().trim().max(100).nullable().optional(),
  })
  .strict();

export const MasterModelUpdateSchema = MasterModelCreateSchema.partial();

export const MasterModelDtoSchema = z
  .object({
    id: z.string().uuid(),
    shopId: z.string().uuid().nullable(),
    scope: MasterDataScopeSchema,
    visibility: MasterDataVisibilitySchema,
    canonicalId: z.string().uuid().nullable(),
    brandId: z.string().uuid().nullable(),
    categoryId: z.string().uuid().nullable(),
    name: z.string(),
    slug: z.string(),
    modelNumber: z.string().nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const MasterModelListResponseSchema = z
  .object({
    items: z.array(MasterModelDtoSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const MasterAttributeCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: SlugSchema,
    valueType: MasterAttributeValueTypeSchema.default('text'),
    unitId: z.string().uuid().nullable().optional(),
    allowMultiple: z.boolean().default(false),
    options: z.array(MasterAttributeOptionSchema).max(100).default([]),
    conditionalRule: MasterConditionalRuleSchema.nullable().optional(),
  })
  .strict();

export const MasterAttributeUpdateSchema = MasterAttributeCreateSchema.partial();

export const MasterAttributeDtoSchema = z
  .object({
    id: z.string().uuid(),
    shopId: z.string().uuid().nullable(),
    scope: MasterDataScopeSchema,
    visibility: MasterDataVisibilitySchema,
    canonicalId: z.string().uuid().nullable(),
    name: z.string(),
    slug: z.string(),
    valueType: MasterAttributeValueTypeSchema,
    unitId: z.string().uuid().nullable(),
    allowMultiple: z.boolean(),
    options: z.array(MasterAttributeOptionSchema),
    conditionalRule: MasterConditionalRuleSchema.nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const MasterAttributeListResponseSchema = z
  .object({
    items: z.array(MasterAttributeDtoSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const CategoryAttributeAssignSchema = z
  .object({
    items: z
      .array(
        z
          .object({
            attributeId: z.string().uuid(),
            isRequired: z.boolean().default(false),
            sortOrder: z.number().int().nonnegative().default(0),
          })
          .strict(),
      )
      .max(100)
      .refine((items) => new Set(items.map((i) => i.attributeId)).size === items.length, {
        message: 'Duplicate attributes are not allowed in category field assignments',
      }),
  })
  .strict();

export const CategoryAttributeDtoSchema = z
  .object({
    attributeId: z.string().uuid(),
    isRequired: z.boolean(),
    sortOrder: z.number().int(),
    attribute: MasterAttributeDtoSchema,
  })
  .strict();

export const CategoryAttributeListResponseSchema = z
  .object({
    items: z.array(CategoryAttributeDtoSchema),
  })
  .strict();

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
export type MasterAttributeValueType = z.infer<typeof MasterAttributeValueTypeSchema>;
export type MasterAttributeOption = z.infer<typeof MasterAttributeOptionSchema>;
export type MasterConditionalRule = z.infer<typeof MasterConditionalRuleSchema>;
export type MasterUnitCreate = z.infer<typeof MasterUnitCreateSchema>;
export type MasterUnitUpdate = z.infer<typeof MasterUnitUpdateSchema>;
export type MasterUnitDto = z.infer<typeof MasterUnitDtoSchema>;
export type MasterModelCreate = z.infer<typeof MasterModelCreateSchema>;
export type MasterModelUpdate = z.infer<typeof MasterModelUpdateSchema>;
export type MasterModelDto = z.infer<typeof MasterModelDtoSchema>;
export type MasterAttributeCreate = z.infer<typeof MasterAttributeCreateSchema>;
export type MasterAttributeUpdate = z.infer<typeof MasterAttributeUpdateSchema>;
export type MasterAttributeDto = z.infer<typeof MasterAttributeDtoSchema>;
export type MasterUnitListResponse = z.infer<typeof MasterUnitListResponseSchema>;
export type MasterModelListResponse = z.infer<typeof MasterModelListResponseSchema>;
export type MasterAttributeListResponse = z.infer<typeof MasterAttributeListResponseSchema>;
export type CategoryAttributeDto = z.infer<typeof CategoryAttributeDtoSchema>;
export type PendingShareItemDto = z.infer<typeof PendingShareItemDtoSchema>;
export type SuperAdminReviewAction = z.infer<typeof SuperAdminReviewActionSchema>;
export type SuperAdminReviewResult = z.infer<typeof SuperAdminReviewResultSchema>;
