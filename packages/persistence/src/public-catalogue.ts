import { and, asc, count, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import {
  PublicProductDto,
  PublicProductQuery,
  PublicRecommendationItem,
  PublicRecommendationListResponseSchema,
} from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { buildPublicCatalogueFilter } from './public-catalogue-filters.js';
import { hydratePublicProducts } from './public-catalogue-hydration.js';
import { brands, categories, productCategories, productRelationships, products } from './schema.js';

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
  const [product] = await db
    .select(publicProductColumns)
    .from(products)
    .where(
      and(
        eq(products.shopId, shopId),
        eq(sql`lower(btrim(${products.slug}))`, normalized),
        eq(products.status, 'published'),
      ),
    )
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
  const filter = buildPublicCatalogueFilter(shopId, query);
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

export async function listPublicCategories(
  db: DbExecutor,
  shopId: string,
  params?: { q?: string },
): Promise<Array<typeof categories.$inferSelect>> {
  const conditions = [
    sql`(${categories.shopId} = ${shopId} OR ${categories.scope} = 'global')`,
    sql`EXISTS (
      SELECT 1 FROM ${productCategories} pc
      INNER JOIN ${products} p ON pc.product_id = p.id
      WHERE (pc.category_id = ${categories.id} OR pc.category_id IN (
        SELECT sub.id FROM ${categories} sub WHERE sub.parent_id = ${categories.id} AND (sub.shop_id = ${shopId} OR sub.scope = 'global')
      ))
      AND p.shop_id = ${shopId}
      AND p.status = 'published'
    )`,
  ];
  if (params?.q) {
    const term = `%${params.q.trim()}%`;
    conditions.push(or(ilike(categories.name, term), ilike(categories.slug, term))!);
  }
  return db
    .select()
    .from(categories)
    .where(and(...conditions))
    .orderBy(categories.name);
}

export async function listPublicBrands(
  db: DbExecutor,
  shopId: string,
  params?: { q?: string },
): Promise<Array<typeof brands.$inferSelect>> {
  const conditions = [
    sql`(${brands.shopId} = ${shopId} OR ${brands.scope} = 'global')`,
    sql`EXISTS (
      SELECT 1 FROM ${products} p
      WHERE p.brand_id = ${brands.id}
      AND p.shop_id = ${shopId}
      AND p.status = 'published'
    )`,
  ];
  if (params?.q) {
    const term = `%${params.q.trim()}%`;
    conditions.push(or(ilike(brands.name, term), ilike(brands.slug, term))!);
  }
  return db
    .select()
    .from(brands)
    .where(and(...conditions))
    .orderBy(brands.name);
}
