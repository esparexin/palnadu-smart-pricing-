import { and, eq, sql } from 'drizzle-orm';
import type { ProductRelationshipType } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { productRelationships, products } from './schema.js';

async function productInShop(db: DbExecutor, shopId: string, productId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: products.id })
    .from(products)
    .where(and(eq(products.id, productId), eq(products.shopId, shopId)))
    .limit(1);
  return Boolean(row);
}

const DEPENDENCY_CYCLE_TYPES = new Set<ProductRelationshipType>([
  'required_dependency',
  'installation_requirement',
]);

async function assertNoDependencyCycle(
  db: DbExecutor,
  shopId: string,
  sourceProductId: string,
  targetProductId: string,
  relationshipType: ProductRelationshipType,
): Promise<void> {
  if (!DEPENDENCY_CYCLE_TYPES.has(relationshipType)) return;
  const cycleRows = await db.execute<{ id: string }>(sql`
    WITH RECURSIVE reachable AS (
      SELECT pr.target_product_id AS product_id
      FROM ${productRelationships} pr
      INNER JOIN ${products} p ON p.id = pr.source_product_id
      WHERE pr.source_product_id = ${targetProductId}
        AND p.shop_id = ${shopId}
        AND pr.relationship_type IN ('required_dependency', 'installation_requirement')
      UNION
      SELECT pr.target_product_id AS product_id
      FROM ${productRelationships} pr
      INNER JOIN reachable r ON r.product_id = pr.source_product_id
      INNER JOIN ${products} p ON p.id = pr.source_product_id
      WHERE p.shop_id = ${shopId}
        AND pr.relationship_type IN ('required_dependency', 'installation_requirement')
    )
    SELECT product_id AS id FROM reachable WHERE product_id = ${sourceProductId} LIMIT 1
  `);
  if (cycleRows.length > 0) {
    throw Object.assign(
      new Error('Circular product dependency detected between source and target products'),
      { code: 'DEPENDENCY_CYCLE' },
    );
  }
}

export async function createProductRelationship(
  db: DbExecutor,
  shopId: string,
  sourceProductId: string,
  input: {
    targetProductId: string;
    relationshipType: ProductRelationshipType;
    confirmedByAdmin?: boolean;
    notes?: string | null;
  },
) {
  const [srcOk, tgtOk] = await Promise.all([
    productInShop(db, shopId, sourceProductId),
    productInShop(db, shopId, input.targetProductId),
  ]);
  if (!srcOk || !tgtOk) {
    throw Object.assign(new Error('Product not found in active shop'), {
      code: 'PRODUCT_NOT_FOUND',
    });
  }

  await assertNoDependencyCycle(
    db,
    shopId,
    sourceProductId,
    input.targetProductId,
    input.relationshipType,
  );

  const [created] = await db
    .insert(productRelationships)
    .values({
      sourceProductId,
      targetProductId: input.targetProductId,
      relationshipType: input.relationshipType,
      confirmedByAdmin: input.confirmedByAdmin ?? true,
      notes: input.notes ?? null,
    })
    .returning();
  return created;
}

export async function findProductRelationshipById(
  db: DbExecutor,
  shopId: string,
  sourceProductId: string,
  id: string,
) {
  const rows = await db
    .select({ rel: productRelationships })
    .from(productRelationships)
    .innerJoin(products, eq(productRelationships.sourceProductId, products.id))
    .where(
      and(
        eq(productRelationships.id, id),
        eq(productRelationships.sourceProductId, sourceProductId),
        eq(products.shopId, shopId),
      ),
    )
    .limit(1);
  return rows[0]?.rel ?? null;
}

export async function findRelationshipBySourceTargetType(
  db: DbExecutor,
  shopId: string,
  sourceProductId: string,
  targetProductId: string,
  relationshipType: string,
  excludeId?: string,
) {
  const conditions = [
    eq(products.shopId, shopId),
    eq(productRelationships.sourceProductId, sourceProductId),
    eq(productRelationships.targetProductId, targetProductId),
    eq(productRelationships.relationshipType, relationshipType),
  ];
  if (excludeId) conditions.push(sql`${productRelationships.id} <> ${excludeId}`);

  const rows = await db
    .select({ id: productRelationships.id })
    .from(productRelationships)
    .innerJoin(products, eq(productRelationships.sourceProductId, products.id))
    .where(and(...conditions))
    .limit(1);
  return rows[0] ?? null;
}

export async function listProductRelationships(
  db: DbExecutor,
  shopId: string,
  sourceProductId: string,
) {
  const rows = await db
    .select({ rel: productRelationships })
    .from(productRelationships)
    .innerJoin(products, eq(productRelationships.sourceProductId, products.id))
    .where(
      and(eq(productRelationships.sourceProductId, sourceProductId), eq(products.shopId, shopId)),
    )
    .orderBy(productRelationships.createdAt);
  return rows.map((r) => r.rel);
}

export async function updateProductRelationship(
  db: DbExecutor,
  shopId: string,
  sourceProductId: string,
  id: string,
  input: {
    relationshipType?: ProductRelationshipType;
    confirmedByAdmin?: boolean;
    notes?: string | null;
  },
) {
  const existing = await findProductRelationshipById(db, shopId, sourceProductId, id);
  if (!existing) return null;

  if (input.relationshipType) {
    await assertNoDependencyCycle(
      db,
      shopId,
      sourceProductId,
      existing.targetProductId,
      input.relationshipType,
    );
  }

  const [updated] = await db
    .update(productRelationships)
    .set(input)
    .where(
      and(
        eq(productRelationships.id, id),
        eq(productRelationships.sourceProductId, sourceProductId),
      ),
    )
    .returning();
  return updated ?? null;
}

export async function deleteProductRelationship(
  db: DbExecutor,
  shopId: string,
  sourceProductId: string,
  id: string,
) {
  const existing = await findProductRelationshipById(db, shopId, sourceProductId, id);
  if (!existing) return false;

  const deleted = await db
    .delete(productRelationships)
    .where(
      and(
        eq(productRelationships.id, id),
        eq(productRelationships.sourceProductId, sourceProductId),
      ),
    )
    .returning({ id: productRelationships.id });
  return deleted.length > 0;
}
