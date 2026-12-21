import { z } from 'zod';
import {
  MasterDataScopeSchema,
  MasterDataVisibilitySchema,
  OptionalBarcodeSchema,
  OptionalGtinSchema,
  OptionalMpnSchema,
  SlugSchema,
} from './catalogue.js';
import { MasterAttributeDtoSchema } from './master-attributes.js';

export * from './master-attributes.js';
export * from './master-data-governance.js';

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
    mpn: OptionalMpnSchema,
    barcode: OptionalBarcodeSchema,
    gtin: OptionalGtinSchema,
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
    mpn: OptionalMpnSchema,
    barcode: OptionalBarcodeSchema,
    gtin: OptionalGtinSchema,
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

export type MasterUnitCreate = z.infer<typeof MasterUnitCreateSchema>;
export type MasterUnitUpdate = z.infer<typeof MasterUnitUpdateSchema>;
export type MasterUnitDto = z.infer<typeof MasterUnitDtoSchema>;
export type MasterModelCreate = z.infer<typeof MasterModelCreateSchema>;
export type MasterModelUpdate = z.infer<typeof MasterModelUpdateSchema>;
export type MasterModelDto = z.infer<typeof MasterModelDtoSchema>;
export type MasterUnitListResponse = z.infer<typeof MasterUnitListResponseSchema>;
export type MasterModelListResponse = z.infer<typeof MasterModelListResponseSchema>;
export type CategoryAttributeDto = z.infer<typeof CategoryAttributeDtoSchema>;
