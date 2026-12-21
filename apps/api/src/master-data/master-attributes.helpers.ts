import { findConditionalRuleCycle, type MasterConditionalRule } from '@palnadu/contracts';
import {
  findMasterAttributeConflict,
  listMasterAttributes,
  type DbExecutor,
} from '@palnadu/persistence';
import { errorResponse } from '../auth/auth.guards.js';

export async function validateAttributeWrite(
  db: DbExecutor,
  shopId: string,
  slug: string,
  rule: MasterConditionalRule | null | undefined,
  dupInput: { name?: string; slug?: string },
  requestId: string,
  excludeId?: string,
) {
  const cycleErr = await validateAttributeConditionalRule(
    db,
    shopId,
    slug,
    rule,
    requestId,
    excludeId,
  );
  if (cycleErr) return { status: 400 as const, error: cycleErr };

  const dupErr = await findAttributeDuplicateError(db, shopId, dupInput, requestId, excludeId);
  if (dupErr) return { status: 409 as const, error: dupErr };

  return null;
}

export async function validateAttributeConditionalRule(
  db: DbExecutor,
  shopId: string,
  slug: string,
  rule: MasterConditionalRule | null | undefined,
  requestId: string,
  excludeId?: string,
) {
  if (!rule) return null;
  if (rule.dependsOnAttributeSlug === slug) {
    return errorResponse(
      'CONDITIONAL_CYCLE',
      'Attribute conditional rule cannot depend on itself',
      requestId,
    );
  }
  const existingAttrs = await listMasterAttributes(db, shopId, { limit: 100 });
  const cycle = findConditionalRuleCycle([
    ...existingAttrs.items
      .filter((a) => a.id !== excludeId)
      .map((a) => ({ slug: a.slug, conditionalRule: a.conditionalRule })),
    { slug, conditionalRule: rule },
  ]);
  if (cycle) {
    return errorResponse(
      'CONDITIONAL_CYCLE',
      `Circular conditional rule detected involving "${cycle}"`,
      requestId,
    );
  }
  return null;
}

export async function findAttributeDuplicateError(
  db: DbExecutor,
  shopId: string,
  input: { name?: string; slug?: string },
  requestId: string,
  excludeId?: string,
) {
  if (!input.name && !input.slug) return null;
  const dup = await findMasterAttributeConflict(db, shopId, input, excludeId);
  return dup
    ? errorResponse('DUPLICATE_ATTRIBUTE', 'Attribute name or slug already exists', requestId)
    : null;
}
