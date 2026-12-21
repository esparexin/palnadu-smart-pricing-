import { and, asc, count, desc, eq, inArray, sql, type SQL } from 'drizzle-orm';
import {
  PublicProductDto,
  PublicProductQuery,
  PublicRecommendationItem,
  PublicRecommendationListResponseSchema,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { resolveEffectiveEnabledCategoryIds } from './category-hierarchy.js';
import {
  buildEnabledCategoriesFilter,
  buildPublicCatalogueFilter,
} from './public-catalogue-filters.js';
import { hydratePublicProducts } from './public-catalogue-hydration.js';
import { productRelationships, products } from './schema.js';

export { listPublicBrands, listPublicCategories } from './public-catalogue-taxonomy.js';

const publicProductColumns = {
  id: products.id,
  brandId: products.brandId,
  slug: products.slug,
  name: products.name,
  productRole: products.productRole,
  model: products.model,
  mpn: products.mpn,
  barcode: products.barcode,
  gtin: products.gtin,
  description: products.description,
  unit: products.unit,
  specifications: products.specifications,
};

export async function findPublicProductBySlug(
  db: DbExecutor,
  shopId: string,
  slug: string,
): Promise<PublicProductDto | null> {
  const normalized = slug.trim().toLowerCase();
  const enabledCategoryIds = await resolveEffectiveEnabledCategoryIds(db, shopId);
  const enabledClause = buildEnabledCategoriesFilter(enabledCategoryIds);

  const conditions: SQL[] = [
    eq(products.shopId, shopId),
    eq(sql`lower(btrim(${products.slug}))`, normalized),
    eq(products.status, 'published'),
  ];
  if (enabledClause) conditions.push(enabledClause);

  const [product] = await db
    .select(publicProductColumns)
    .from(products)
    .where(and(...conditions))
    .limit(1);

  if (!product) return null;

  const [dto] = await hydratePublicProducts(db, [product]);
  return dto ?? null;
}

export async function listPublicProducts(
  db: DbExecutor,
  shopId: string,
  query: PublicProductQuery,
): Promise<{ items: PublicProductDto[]; total: number }> {
  const { limit, offset, sort } = query;
  const enabledCategoryIds = await resolveEffectiveEnabledCategoryIds(db, shopId);
  const filter = buildPublicCatalogueFilter(shopId, query, { enabledCategoryIds });
  const orderCols =
    sort === 'newest'
      ? [desc(products.createdAt), asc(products.name), asc(products.id)]
      : sort === 'name_desc'
        ? [desc(products.name), asc(products.id)]
        : [asc(products.name), asc(products.id)];
  const productRows = await db
    .select(publicProductColumns)
    .from(products)
    .where(filter)
    .limit(limit)
    .offset(offset)
    .orderBy(...orderCols);

  let total: number;
  if (offset === 0 && productRows.length < limit) {
    total = productRows.length;
  } else {
    const totalResult = await db.select({ count: count() }).from(products).where(filter);
    total = totalResult[0]?.count ?? 0;
  }

  if (productRows.length === 0) {
    return { items: [], total };
  }

  const items = await hydratePublicProducts(db, productRows);
  return { items, total };
}

export async function listPublicRecommendations(
  db: DbExecutor,
  shopId: string,
  productIdOrSlug: string,
): Promise<PublicRecommendationItem[] | null> {
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    productIdOrSlug,
  );
  const enabledCategoryIds = await resolveEffectiveEnabledCategoryIds(db, shopId);
  const enabledClause = buildEnabledCategoriesFilter(enabledCategoryIds);

  const [sourceProduct] = await db
    .select({ id: products.id })
    .from(products)
    .where(
      and(
        eq(products.shopId, shopId),
        isUuid
          ? eq(products.id, productIdOrSlug)
          : eq(sql`lower(btrim(${products.slug}))`, productIdOrSlug.trim().toLowerCase()),
        eq(products.status, 'published'),
        ...(enabledClause ? [enabledClause] : []),
      ),
    )
    .limit(1);

  if (!sourceProduct) return null;

  const relRows = await db
    .select({
      relationshipType: productRelationships.relationshipType,
      notes: productRelationships.notes,
      targetProductId: productRelationships.targetProductId,
    })
    .from(productRelationships)
    .innerJoin(products, eq(productRelationships.targetProductId, products.id))
    .where(
      and(
        eq(productRelationships.sourceProductId, sourceProduct.id),
        eq(productRelationships.confirmedByAdmin, true),
        eq(products.shopId, shopId),
        eq(products.status, 'published'),
        ...(enabledClause ? [enabledClause] : []),
      ),
    )
    .orderBy(productRelationships.createdAt);

  if (relRows.length === 0) return [];

  const targetIds = relRows.map((r) => r.targetProductId);
  const targetProducts = await db
    .select(publicProductColumns)
    .from(products)
    .where(and(inArray(products.id, targetIds), eq(products.shopId, shopId)));
  const targetDtos = await hydratePublicProducts(db, targetProducts);
  const targetMap = new Map(targetDtos.map((d) => [d.id, d]));

  const results: PublicRecommendationItem[] = [];
  for (const rel of relRows) {
    const targetDto = targetMap.get(rel.targetProductId);
    if (targetDto) {
      results.push({
        relationshipType: rel.relationshipType as PublicRecommendationItem['relationshipType'],
        product: targetDto,
        notes: rel.notes,
      });
    }
  }

  return PublicRecommendationListResponseSchema.parse(results);
}
