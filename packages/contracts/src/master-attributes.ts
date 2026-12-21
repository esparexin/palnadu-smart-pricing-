import { z } from 'zod';
import { MasterDataScopeSchema, MasterDataVisibilitySchema, SlugSchema } from './catalogue.js';

export const MasterAttributeValueTypeSchema = z.enum([
  'text',
  'number',
  'boolean',
  'select',
  'multi_select',
]);

interface GroupState {
  hasQuantifier: boolean;
  hasAlternation: boolean;
}

function isRepeatingQuantifier(ch: string | undefined): boolean {
  return ch === '+' || ch === '*' || ch === '{';
}

function hasUnsafeQuantifiedGroup(trimmed: string): boolean {
  let state: GroupState = { hasQuantifier: false, hasAlternation: false };
  const stack: GroupState[] = [];
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === '\\') {
      i += 1;
      continue;
    }
    if (ch === '(') {
      stack.push(state);
      state = { hasQuantifier: false, hasAlternation: false };
    } else if (ch === ')') {
      const inner = state;
      state = stack.pop() ?? { hasQuantifier: false, hasAlternation: false };
      if ((inner.hasQuantifier || inner.hasAlternation) && isRepeatingQuantifier(trimmed[i + 1])) {
        return true;
      }
    } else if (ch === '|') {
      state.hasAlternation = true;
    } else if (isRepeatingQuantifier(ch)) {
      if ((ch === '+' || ch === '*') && isRepeatingQuantifier(trimmed[i + 1])) return true;
      state.hasQuantifier = true;
    }
  }
  return false;
}

/**
 * Rejects syntactically invalid patterns, backreferences, lookarounds, quantified alternations,
 * and nested quantifiers that can trigger catastrophic backtracking (ReDoS).
 */
export function isSafeValidationRegex(pattern: string): boolean {
  const trimmed = pattern.trim();
  if (!trimmed || trimmed.length > 200) return false;
  if (/\\[1-9]/.test(trimmed) || /\(\?[<=!]/.test(trimmed)) return false;
  if (hasUnsafeQuantifiedGroup(trimmed)) return false;
  try {
    new RegExp(trimmed);
    return true;
  } catch {
    return false;
  }
}

const SafeValidationRegexSchema = z.string().trim().min(1).max(200).refine(isSafeValidationRegex, {
  message: 'validationRegex must be a valid, ReDoS-safe regular expression',
});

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

const MasterAttributeBaseSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    slug: SlugSchema,
    valueType: MasterAttributeValueTypeSchema.default('text'),
    unitId: z.string().uuid().nullable().optional(),
    allowMultiple: z.boolean().default(false),
    options: z.array(MasterAttributeOptionSchema).max(100).default([]),
    conditionalRule: MasterConditionalRuleSchema.nullable().optional(),
    minValue: z.number().finite().nullable().optional(),
    maxValue: z.number().finite().nullable().optional(),
    stepValue: z.number().positive().finite().nullable().optional(),
    validationRegex: SafeValidationRegexSchema.nullable().optional(),
    displayGroup: z.string().trim().min(1).max(80).nullable().optional(),
    isSearchable: z.boolean().optional(),
    isFilterable: z.boolean().optional(),
    isDisplayable: z.boolean().optional(),
    schemaVersion: z.number().int().positive().optional(),
  })
  .strict();

function hasValidNumericBounds(data: { minValue?: number | null; maxValue?: number | null }) {
  return (
    data.minValue === undefined ||
    data.minValue === null ||
    data.maxValue === undefined ||
    data.maxValue === null ||
    data.minValue <= data.maxValue
  );
}

export const MasterAttributeCreateSchema = MasterAttributeBaseSchema.refine(hasValidNumericBounds, {
  message: 'minValue cannot exceed maxValue',
  path: ['maxValue'],
});

export const MasterAttributeUpdateSchema = MasterAttributeBaseSchema.partial().refine(
  hasValidNumericBounds,
  {
    message: 'minValue cannot exceed maxValue',
    path: ['maxValue'],
  },
);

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
    minValue: z.number().finite().nullable().optional(),
    maxValue: z.number().finite().nullable().optional(),
    stepValue: z.number().positive().finite().nullable().optional(),
    validationRegex: z.string().nullable().optional(),
    displayGroup: z.string().nullable().optional(),
    isSearchable: z.boolean().optional(),
    isFilterable: z.boolean().optional(),
    isDisplayable: z.boolean().optional(),
    schemaVersion: z.number().int().positive().optional(),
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

export type MasterAttributeValueType = z.infer<typeof MasterAttributeValueTypeSchema>;
export type MasterAttributeOption = z.infer<typeof MasterAttributeOptionSchema>;
export type MasterConditionalRule = z.infer<typeof MasterConditionalRuleSchema>;
export type MasterAttributeCreate = z.infer<typeof MasterAttributeCreateSchema>;
export type MasterAttributeUpdate = z.infer<typeof MasterAttributeUpdateSchema>;
export type MasterAttributeDto = z.infer<typeof MasterAttributeDtoSchema>;
export type MasterAttributeListResponse = z.infer<typeof MasterAttributeListResponseSchema>;
