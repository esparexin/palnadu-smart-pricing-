import type { ResolvedProductFieldDto } from './form-templates.js';
import { isSafeValidationRegex, type MasterConditionalRule } from './master-data.js';

export function isConditionalRuleSatisfied(
  rule: MasterConditionalRule | null | undefined,
  specs: Record<string, unknown>,
): boolean {
  if (!rule) return true;
  const raw = specs[rule.dependsOnAttributeSlug];
  if (raw === undefined || raw === null || raw === '') return false;
  if (Array.isArray(raw) && raw.length === 0) return false;
  const values = Array.isArray(raw) ? raw.map(String) : [String(raw)];
  const expected = Array.isArray(rule.value) ? rule.value.map(String) : [String(rule.value)];

  if (rule.operator === 'eq') return values.includes(expected[0] ?? '');
  if (rule.operator === 'neq') return !values.includes(expected[0] ?? '');
  return values.some((v) => expected.includes(v));
}

export function hasSpecValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

export function isFieldVisiblySatisfied(
  field: Pick<ResolvedProductFieldDto, 'slug' | 'conditionalRule'>,
  fieldsBySlug: ReadonlyMap<string, Pick<ResolvedProductFieldDto, 'slug' | 'conditionalRule'>>,
  specs: Record<string, unknown>,
  visited: Set<string> = new Set(),
): boolean {
  if (!field.conditionalRule) return true;
  if (visited.has(field.slug)) return false;
  visited.add(field.slug);
  const parent = fieldsBySlug.get(field.conditionalRule.dependsOnAttributeSlug);
  if (
    parent &&
    parent.slug !== field.slug &&
    !isFieldVisiblySatisfied(parent, fieldsBySlug, specs, visited)
  ) {
    return false;
  }
  return isConditionalRuleSatisfied(field.conditionalRule, specs);
}

export function applyFieldDefaultValues(
  fields: readonly ResolvedProductFieldDto[],
  specs: Record<string, unknown>,
): Record<string, unknown> {
  const bySlug = new Map(fields.map((f) => [f.slug, f]));
  let changed = false;
  const next = { ...specs };
  for (const field of fields) {
    if (!hasSpecValue(field.defaultValue)) continue;
    if (hasSpecValue(next[field.slug])) continue;
    if (!isFieldVisiblySatisfied(field, bySlug, next)) continue;
    next[field.slug] = field.defaultValue;
    changed = true;
  }
  return changed ? next : specs;
}

function validateSelectSpecValue(
  field: Pick<ResolvedProductFieldDto, 'name' | 'valueType' | 'options'>,
  value: unknown,
): string | null {
  if (field.valueType === 'select') {
    if (typeof value !== 'string') return `"${field.name}" must be a text option.`;
    const invalid = field.options.length > 0 && !field.options.some((o) => o.value === value);
    return invalid ? `"${field.name}" has an invalid option.` : null;
  }
  if (!Array.isArray(value)) return `"${field.name}" must be a list of options.`;
  const hasInvalid =
    field.options.length > 0 &&
    value.some((v) => typeof v !== 'string' || !field.options.some((o) => o.value === v));
  return hasInvalid ? `"${field.name}" contains an invalid option.` : null;
}

export function isAlignedToStep(value: number, step: number, base = 0): boolean {
  if (!Number.isFinite(step) || step <= 0) return true;
  const diff = Math.abs(value - base);
  const ratio = diff / step;
  const nearest = Math.round(ratio);
  return Math.abs(ratio - nearest) <= 1e-6;
}

function validateNumberSpecValue(
  field: Pick<ResolvedProductFieldDto, 'name' | 'minValue' | 'maxValue' | 'stepValue'>,
  value: unknown,
): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return `"${field.name}" must be a valid number.`;
  }
  if (typeof field.minValue === 'number' && value < field.minValue) {
    return `"${field.name}" must be at least ${field.minValue}.`;
  }
  if (typeof field.maxValue === 'number' && value > field.maxValue) {
    return `"${field.name}" must be at most ${field.maxValue}.`;
  }
  if (typeof field.stepValue === 'number' && field.stepValue > 0) {
    const base = typeof field.minValue === 'number' ? field.minValue : 0;
    if (!isAlignedToStep(value, field.stepValue, base)) {
      return `"${field.name}" must increment in steps of ${field.stepValue}.`;
    }
  }
  return null;
}

function validateTextSpecValue(
  field: Pick<ResolvedProductFieldDto, 'name' | 'validationRegex'>,
  value: unknown,
): string | null {
  if (typeof value !== 'string') return `"${field.name}" must be text.`;
  if (!field.validationRegex || !isSafeValidationRegex(field.validationRegex)) return null;
  try {
    return new RegExp(field.validationRegex).test(value)
      ? null
      : `"${field.name}" does not match the required format.`;
  } catch {
    return null;
  }
}

/** Detects circular conditionalRule dependencies across a set of attribute/template fields. */
export function findConditionalRuleCycle(
  fields: ReadonlyArray<{ slug: string; conditionalRule?: MasterConditionalRule | null }>,
): string | null {
  const deps = new Map<string, string>();
  for (const field of fields) {
    if (field.conditionalRule?.dependsOnAttributeSlug) {
      deps.set(field.slug, field.conditionalRule.dependsOnAttributeSlug);
    }
  }
  for (const start of deps.keys()) {
    const seen = new Set<string>([start]);
    let curr = deps.get(start);
    while (curr) {
      if (seen.has(curr)) return start;
      seen.add(curr);
      curr = deps.get(curr);
    }
  }
  return null;
}

export function validateSpecValueType(
  field: Pick<
    ResolvedProductFieldDto,
    'name' | 'valueType' | 'options' | 'minValue' | 'maxValue' | 'stepValue' | 'validationRegex'
  >,
  value: unknown,
): string | null {
  if (!hasSpecValue(value)) return null;
  if (field.valueType === 'boolean') {
    return typeof value === 'boolean' ? null : `"${field.name}" must be true or false.`;
  }
  if (field.valueType === 'number') return validateNumberSpecValue(field, value);
  if (field.valueType === 'select' || field.valueType === 'multi_select') {
    return validateSelectSpecValue(field, value);
  }
  return validateTextSpecValue(field, value);
}

/** Validates supplied field types always; enforces required fields only when enforceRequired is true. */
export function validateSpecificationsAgainstFields(
  fields: readonly ResolvedProductFieldDto[],
  specs: Record<string, unknown>,
  options: { enforceRequired: boolean },
): string | null {
  const bySlug = new Map(fields.map((f) => [f.slug, f]));
  for (const field of fields) {
    if (!isFieldVisiblySatisfied(field, bySlug, specs)) continue;
    const raw = specs[field.slug];
    const typeError = validateSpecValueType(field, raw);
    if (typeError) return typeError;
    if (options.enforceRequired && field.isRequired && !hasSpecValue(raw)) {
      return `"${field.name}" is required before publishing.`;
    }
  }
  return null;
}

export function cleanSpecificationsForSave(
  specs: Record<string, unknown>,
  fields: readonly Pick<ResolvedProductFieldDto, 'slug' | 'conditionalRule'>[],
): Record<string, unknown> {
  const bySlug = new Map(fields.map((f) => [f.slug, f]));
  const hiddenSlugs = new Set(
    fields.filter((f) => !isFieldVisiblySatisfied(f, bySlug, specs)).map((f) => f.slug),
  );
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(specs)) {
    const key = k.trim();
    if (!key || hiddenSlugs.has(key) || !hasSpecValue(v)) continue;
    out[key] = typeof v === 'string' ? v.trim() : v;
  }
  return out;
}
