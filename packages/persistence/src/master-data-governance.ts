import { and, desc, eq } from 'drizzle-orm';
import type {
  MasterDataEntityType,
  MasterDataVisibility,
  PendingShareItemDto,
  SuperAdminReviewAction,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { brands, categories } from './catalogue-classification.schema.js';
import { masterAttributes, masterModels, masterUnits } from './master-data.schema.js';
import { persistenceError } from './master-data.helpers.js';
import { resolveGlobalCopy } from './master-data-promotion.js';

function getTable(entityType: MasterDataEntityType) {
  switch (entityType) {
    case 'brand':
      return brands;
    case 'category':
      return categories;
    case 'unit':
      return masterUnits;
    case 'model':
      return masterModels;
    case 'attribute':
      return masterAttributes;
  }
}

export async function requestShareMasterRecord(
  db: DbExecutor,
  shopId: string,
  entityType: MasterDataEntityType,
  id: string,
) {
  const table = getTable(entityType);
  const [updated] = await db
    .update(table)
    .set({ visibility: 'shared_pending', updatedAt: new Date() })
    .where(and(eq(table.id, id), eq(table.shopId, shopId), eq(table.scope, 'shop')))
    .returning();
  return updated ?? null;
}

export async function listPendingSharedMasterRecords(
  db: DbExecutor,
): Promise<PendingShareItemDto[]> {
  const types: MasterDataEntityType[] = ['brand', 'category', 'unit', 'model', 'attribute'];
  const groups = await Promise.all(
    types.map(async (entityType) => {
      const table = getTable(entityType);
      const rows = await db
        .select({
          id: table.id,
          name: table.name,
          slug: table.slug,
          visibility: table.visibility,
          canonicalId: table.canonicalId,
          updatedAt: table.updatedAt,
        })
        .from(table)
        .where(and(eq(table.scope, 'shop'), eq(table.visibility, 'shared_pending')))
        .orderBy(desc(table.updatedAt));
      return rows.map((row) => ({
        id: row.id,
        entityType,
        name: row.name,
        slug: row.slug,
        visibility: row.visibility as MasterDataVisibility,
        canonicalId: row.canonicalId,
        updatedAt: row.updatedAt.toISOString(),
      }));
    }),
  );
  return groups.flat().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function reviewSharedMasterRecord(
  db: DbExecutor,
  entityType: MasterDataEntityType,
  sourceId: string,
  input: SuperAdminReviewAction,
) {
  return db.transaction(async (tx) => {
    const table = getTable(entityType);
    const [source] = await tx
      .select()
      .from(table)
      .where(and(eq(table.id, sourceId), eq(table.scope, 'shop')))
      .limit(1);
    if (!source) return null;

    if (input.action === 'reject') {
      await tx
        .update(table)
        .set({ visibility: 'private', updatedAt: new Date() })
        .where(eq(table.id, sourceId));
      return {
        entityType,
        sourceId,
        visibility: 'private' as const,
        canonicalId: source.canonicalId,
      };
    }

    let globalTargetId = input.canonicalId ?? null;
    if (input.action === 'link_canonical') {
      if (!globalTargetId) {
        throw persistenceError('CANONICAL_REQUIRED', 'canonicalId is required for link_canonical');
      }
      const [target] = await tx
        .select({ id: table.id })
        .from(table)
        .where(and(eq(table.id, globalTargetId), eq(table.scope, 'global')))
        .limit(1);
      if (!target)
        throw persistenceError('CANONICAL_NOT_FOUND', 'Global canonical record not found');
    } else if (!globalTargetId) {
      globalTargetId = await resolveGlobalCopy(tx, entityType, source);
    }

    await tx
      .update(table)
      .set({ visibility: 'approved_global', canonicalId: globalTargetId, updatedAt: new Date() })
      .where(eq(table.id, sourceId));

    return {
      entityType,
      sourceId,
      visibility: 'approved_global' as const,
      canonicalId: globalTargetId,
    };
  });
}
