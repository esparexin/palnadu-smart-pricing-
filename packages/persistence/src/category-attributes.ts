import { and, asc, eq, inArray } from 'drizzle-orm';
import type { DbExecutor } from './client.js';
import { categories } from './catalogue-classification.schema.js';
import { categoryAttributes, masterAttributes } from './master-data.schema.js';
import { persistenceError, scopedReadFilter } from './master-data.helpers.js';

export async function listCategoryAttributes(db: DbExecutor, shopId: string, categoryId: string) {
  const [cat] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.id, categoryId),
        scopedReadFilter(categories.shopId, categories.scope, shopId),
      ),
    )
    .limit(1);
  if (!cat) return null;

  return db
    .select({
      isRequired: categoryAttributes.isRequired,
      sortOrder: categoryAttributes.sortOrder,
      attribute: masterAttributes,
    })
    .from(categoryAttributes)
    .innerJoin(masterAttributes, eq(categoryAttributes.attributeId, masterAttributes.id))
    .where(
      and(
        eq(categoryAttributes.categoryId, categoryId),
        scopedReadFilter(masterAttributes.shopId, masterAttributes.scope, shopId),
      ),
    )
    .orderBy(asc(categoryAttributes.sortOrder), asc(masterAttributes.name));
}

export async function replaceCategoryAttributes(
  db: DbExecutor,
  shopId: string | null,
  categoryId: string,
  items: Array<{ attributeId: string; isRequired: boolean; sortOrder: number }>,
) {
  const [cat] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.id, categoryId),
        shopId ? eq(categories.shopId, shopId) : eq(categories.scope, 'global'),
      ),
    )
    .limit(1);
  if (!cat) {
    throw persistenceError(
      'CATEGORY_NOT_FOUND',
      shopId ? 'Editable shop category not found' : 'Editable global category not found',
    );
  }

  if (items.length > 0) {
    const attrIds = items.map((i) => i.attributeId);
    const valid = await db
      .select({ id: masterAttributes.id })
      .from(masterAttributes)
      .where(
        and(
          inArray(masterAttributes.id, attrIds),
          shopId
            ? scopedReadFilter(masterAttributes.shopId, masterAttributes.scope, shopId)
            : eq(masterAttributes.scope, 'global'),
        ),
      );
    if (valid.length !== new Set(attrIds).size) {
      throw persistenceError('ATTRIBUTE_NOT_FOUND', 'One or more attributes do not exist');
    }
  }

  await db.transaction(async (tx) => {
    await tx.delete(categoryAttributes).where(eq(categoryAttributes.categoryId, categoryId));
    if (items.length > 0) {
      await tx.insert(categoryAttributes).values(
        items.map((item) => ({
          categoryId,
          attributeId: item.attributeId,
          isRequired: item.isRequired,
          sortOrder: item.sortOrder,
        })),
      );
    }
  });
  if (!shopId) {
    return db
      .select({
        isRequired: categoryAttributes.isRequired,
        sortOrder: categoryAttributes.sortOrder,
        attribute: masterAttributes,
      })
      .from(categoryAttributes)
      .innerJoin(masterAttributes, eq(categoryAttributes.attributeId, masterAttributes.id))
      .where(eq(categoryAttributes.categoryId, categoryId))
      .orderBy(asc(categoryAttributes.sortOrder), asc(masterAttributes.name));
  }
  return listCategoryAttributes(db, shopId, categoryId);
}
