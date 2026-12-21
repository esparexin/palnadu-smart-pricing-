import { z } from 'zod';
import { MasterDataScopeSchema, MasterDataVisibilitySchema, SlugSchema } from './catalogue.js';
import {
  MasterAttributeDtoSchema,
  MasterAttributeOptionSchema,
  MasterAttributeValueTypeSchema,
  MasterConditionalRuleSchema,
} from './master-data.js';

export const TemplateFieldSectionSchema = z.enum(['essential', 'additional']);

export const TemplateFieldInputSchema = z
  .object({
    attributeId: z.string().uuid(),
    section: TemplateFieldSectionSchema.default('essential'),
    isRequired: z.boolean().default(false),
    sortOrder: z.number().int().nonnegative().default(0),
    defaultValue: z.unknown().nullable().optional(),
    labelOverride: z.string().trim().min(1).max(100).nullable().optional(),
    unitIdOverride: z.string().uuid().nullable().optional(),
    optionsOverride: z.array(MasterAttributeOptionSchema).max(100).nullable().optional(),
    conditionalRuleOverride: MasterConditionalRuleSchema.nullable().optional(),
    isVariantOption: z.boolean().default(false),
  })
  .strict();

export const TemplateFieldDtoSchema = z
  .object({
    id: z.string().uuid(),
    templateId: z.string().uuid(),
    attributeId: z.string().uuid(),
    section: TemplateFieldSectionSchema,
    isRequired: z.boolean(),
    sortOrder: z.number().int(),
    defaultValue: z.unknown().nullable(),
    labelOverride: z.string().nullable(),
    unitIdOverride: z.string().uuid().nullable(),
    optionsOverride: z.array(MasterAttributeOptionSchema).nullable(),
    conditionalRuleOverride: MasterConditionalRuleSchema.nullable(),
    isVariantOption: z.boolean(),
    attribute: MasterAttributeDtoSchema,
  })
  .strict();

const TemplateFieldsArraySchema = z
  .array(TemplateFieldInputSchema)
  .max(100)
  .refine((items) => new Set(items.map((i) => i.attributeId)).size === items.length, {
    message: 'Duplicate attributes are not allowed in a form template',
  });

export const FormTemplateCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    slug: SlugSchema,
    description: z.string().trim().max(500).nullable().optional(),
    fields: TemplateFieldsArraySchema.default([]),
    categoryIds: z.array(z.string().uuid()).max(50).default([]),
  })
  .strict();

export const FormTemplateUpdateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    slug: SlugSchema.optional(),
    description: z.string().trim().max(500).nullable().optional(),
    isActive: z.boolean().optional(),
    fields: TemplateFieldsArraySchema.optional(),
    categoryIds: z.array(z.string().uuid()).max(50).optional(),
  })
  .strict();

export const FormTemplateDuplicateSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    slug: SlugSchema.optional(),
    categoryIds: z.array(z.string().uuid()).max(50).optional(),
  })
  .strict();

export const CategoryTemplateAssignSchema = z
  .object({
    categoryIds: z
      .array(z.string().uuid())
      .max(50)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: 'Duplicate category IDs are not allowed',
      }),
  })
  .strict();

export const FormTemplateDtoSchema = z
  .object({
    id: z.string().uuid(),
    shopId: z.string().uuid().nullable(),
    scope: MasterDataScopeSchema,
    visibility: MasterDataVisibilitySchema,
    sourceTemplateId: z.string().uuid().nullable(),
    name: z.string(),
    slug: z.string(),
    description: z.string().nullable(),
    isActive: z.boolean(),
    schemaVersion: z.number().int().positive().optional(),
    fields: z.array(TemplateFieldDtoSchema),
    assignedCategoryIds: z.array(z.string().uuid()),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const FormTemplateListResponseSchema = z
  .object({
    items: z.array(FormTemplateDtoSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const ResolvedProductFieldDtoSchema = z
  .object({
    attributeId: z.string().uuid(),
    slug: z.string(),
    name: z.string(),
    valueType: MasterAttributeValueTypeSchema,
    unitId: z.string().uuid().nullable(),
    unitSymbol: z.string().nullable(),
    options: z.array(MasterAttributeOptionSchema),
    conditionalRule: MasterConditionalRuleSchema.nullable(),
    isRequired: z.boolean(),
    section: TemplateFieldSectionSchema,
    sortOrder: z.number().int(),
    defaultValue: z.unknown().nullable(),
    isVariantOption: z.boolean(),
    source: z.enum(['template', 'category']),
    sourceTemplateId: z.string().uuid().nullable(),
    sourceCategoryId: z.string().uuid().nullable(),
    minValue: z.number().finite().nullable().optional(),
    maxValue: z.number().finite().nullable().optional(),
    stepValue: z.number().positive().finite().nullable().optional(),
    validationRegex: z.string().nullable().optional(),
    displayGroup: z.string().nullable().optional(),
    isSearchable: z.boolean().optional(),
    isFilterable: z.boolean().optional(),
    isDisplayable: z.boolean().optional(),
    schemaVersion: z.number().int().positive().optional(),
  })
  .strict();

export const AppliedTemplateSummarySchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    slug: z.string(),
    categoryId: z.string().uuid().nullable(),
  })
  .strict();

export const ResolvedProductFormSchema = z
  .object({
    appliedTemplates: z.array(AppliedTemplateSummarySchema),
    fields: z.array(ResolvedProductFieldDtoSchema),
  })
  .strict();

export const ProductFormQuerySchema = z
  .object({
    categoryIds: z.union([z.string(), z.array(z.string())]).optional(),
    templateId: z.string().uuid().optional(),
  })
  .strict();

export type TemplateFieldSection = z.infer<typeof TemplateFieldSectionSchema>;
export type TemplateFieldInput = z.infer<typeof TemplateFieldInputSchema>;
export type TemplateFieldDto = z.infer<typeof TemplateFieldDtoSchema>;
export type FormTemplateCreate = z.infer<typeof FormTemplateCreateSchema>;
export type FormTemplateUpdate = z.infer<typeof FormTemplateUpdateSchema>;
export type FormTemplateDuplicate = z.infer<typeof FormTemplateDuplicateSchema>;
export type CategoryTemplateAssign = z.infer<typeof CategoryTemplateAssignSchema>;
export type FormTemplateDto = z.infer<typeof FormTemplateDtoSchema>;
export type FormTemplateListResponse = z.infer<typeof FormTemplateListResponseSchema>;
export type ResolvedProductFieldDto = z.infer<typeof ResolvedProductFieldDtoSchema>;
export type AppliedTemplateSummary = z.infer<typeof AppliedTemplateSummarySchema>;
export type ResolvedProductForm = z.infer<typeof ResolvedProductFormSchema>;
