import { createHash } from 'node:crypto';
import { and, eq, inArray, or, sql } from 'drizzle-orm';
import type { ProductImportUpdate } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { fetchExistingSkuMap } from './catalogue-import-export.js';
import { scopedReadFilter } from './master-data.helpers.js';
import {
  brands,
  categories,
  productCategories,
  products,
  productImages,
  productVariants,
} from './schema.js';

export type Product = typeof products.$inferSelect;
export type Variant = typeof productVariants.$inferSelect;
export interface Target {
  product: Product;
  variants: Variant[];
  variant?: Variant;
  brandName?: string;
  categoryNames: string[];
  fingerprint?: string;
  images: (typeof productImages.$inferSelect)[];
}

function values(items: (string | undefined | null)[]) {
  return [...new Set(items.filter((v): v is string => !!v))];
}

async function loadRelatedCatalogueMaps(
  db: DbExecutor,
  shopId: string,
  parents: Product[],
  lock: boolean,
) {
  const parentIds = parents.map((p) => p.id);
  const variantQuery = db
    .select()
    .from(productVariants)
    .where(and(eq(productVariants.shopId, shopId), inArray(productVariants.productId, parentIds)))
    .orderBy(productVariants.id);
  const variants = lock ? await variantQuery.for('update') : await variantQuery;
  const imageQuery = db
    .select()
    .from(productImages)
    .where(inArray(productImages.productId, parentIds))
    .orderBy(productImages.id);
  const images = lock ? await imageQuery.for('update') : await imageQuery;
  const brandIds = values(parents.map((p) => p.brandId));
  const brandRows =
    brandIds.length > 0
      ? await db
          .select()
          .from(brands)
          .where(
            and(
              scopedReadFilter(brands.shopId, brands.scope, shopId),
              inArray(brands.id, brandIds),
            ),
          )
      : [];
  const catLinks = await db
    .select({ productId: productCategories.productId, name: categories.name })
    .from(productCategories)
    .innerJoin(
      categories,
      and(
        eq(productCategories.categoryId, categories.id),
        scopedReadFilter(categories.shopId, categories.scope, shopId),
      ),
    )
    .where(inArray(productCategories.productId, parentIds));

  const catsByProduct = new Map<string, string[]>();
  for (const link of catLinks) {
    const list = catsByProduct.get(link.productId) ?? [];
    list.push(link.name);
    catsByProduct.set(link.productId, list);
  }
  return { variants, images, catsByProduct, names: new Map(brandRows.map((b) => [b.id, b.name])) };
}

export async function loadCatalogue(
  db: DbExecutor,
  shopId: string,
  rows: ProductImportUpdate[],
  lock: boolean,
) {
  const skus = await fetchExistingSkuMap(db, shopId, values(rows.map((r) => r.sku?.toLowerCase())));
  const ids = values([
    ...rows.map((r) => r.productId),
    ...Array.from(skus.values(), (v) => v.productId),
  ]);
  const slugs = values(rows.map((r) => r.slug));
  const query = db
    .select()
    .from(products)
    .where(
      and(
        eq(products.shopId, shopId),
        or(inArray(products.id, ids), inArray(sql`lower(btrim(${products.slug}))`, slugs)),
      ),
    );
  const parents = lock ? await query.orderBy(products.id).for('update') : await query;
  const byId = new Map<string, Target>();
  const bySlug = new Map<string, Target>();
  if (parents.length > 0) {
    const { variants, images, catsByProduct, names } = await loadRelatedCatalogueMaps(
      db,
      shopId,
      parents,
      lock,
    );
    for (const product of parents) {
      const target: Target = {
        product,
        variants: [],
        images: [],
        brandName: names.get(product.brandId ?? ''),
        categoryNames: catsByProduct.get(product.id) ?? [],
      };
      byId.set(product.id, target);
      bySlug.set(product.slug.trim().toLowerCase(), target);
    }
    for (const v of variants) byId.get(v.productId)?.variants.push(v);
    for (const img of images) byId.get(img.productId)?.images.push(img);
  }
  for (const target of byId.values()) {
    target.fingerprint = createHash('sha256').update(JSON.stringify(target)).digest('hex');
  }
  return { byId, bySlug, skus };
}
export type Catalogue = Awaited<ReturnType<typeof loadCatalogue>>;

function identify(row: ProductImportUpdate, catalogue: Catalogue) {
  const sku = row.sku?.toLowerCase();
  const legacy = sku ? catalogue.skus.get(sku) : undefined;
  if (row.variantId && !row.productId) throw new Error('Variant ID requires its product ID');
  if (row.productId && sku && !row.variantId)
    throw new Error('Supply variant ID with product ID and SKU');
  const id = row.productId ?? legacy?.productId;
  return { id, sku, variantId: row.variantId ?? legacy?.id };
}

export function matchTarget(row: ProductImportUpdate, catalogue: Catalogue): Target {
  const { id, sku, variantId } = identify(row, catalogue);
  const target = id ? catalogue.byId.get(id) : catalogue.bySlug.get(row.slug ?? '');
  if (!target) throw new Error('Unknown product or missing update identifier');
  if (row.slug && catalogue.bySlug.get(row.slug) !== target)
    throw new Error('Product slug conflicts with target');

  const variant = target.variants.find((v) => v.id === variantId);
  if (variantId && !variant) throw new Error('Variant does not belong to this product');
  if (sku && variant?.sku?.trim().toLowerCase() !== sku)
    throw new Error('SKU conflicts with target');
  if (row.rowType && row.rowType !== (variant ? 'variant' : 'product'))
    throw new Error('Row type conflicts with target');
  return { ...target, variant };
}
