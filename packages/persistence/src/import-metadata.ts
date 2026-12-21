import { and, asc, eq, sql } from 'drizzle-orm';
import { resolveBrandFromCatalog, resolveCanonicalBrand, slugify } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { createBrand, findBrandByNormalizedNameOrSlug } from './catalogue-brands.js';
import { createCategory } from './catalogue-categories.js';
import { scopedReadFilter } from './master-data.helpers.js';
import { brands, categories } from './schema.js';

export async function resolveBrand(
  db: DbExecutor,
  shopId: string,
  name?: string,
): Promise<string | null> {
  const trimmed = name?.trim();
  if (!trimmed) return null;

  const catalogBrands = await db
    .select({
      id: brands.id,
      name: brands.name,
      slug: brands.slug,
      aliases: brands.aliases,
      scope: brands.scope,
    })
    .from(brands)
    .where(scopedReadFilter(brands.shopId, brands.scope, shopId))
    .orderBy(asc(brands.scope), asc(brands.name));

  // Prefer shop-owned exact/alias match first, then global match via resolveBrandFromCatalog
  const shopMatch = resolveBrandFromCatalog(
    trimmed,
    catalogBrands.filter((b) => b.scope === 'shop'),
  );
  if (shopMatch) return shopMatch.match.id;

  const globalMatch = resolveBrandFromCatalog(
    trimmed,
    catalogBrands.filter((b) => b.scope === 'global'),
  );
  if (globalMatch) return globalMatch.match.id;

  const resolution = resolveCanonicalBrand(trimmed);
  if (resolution.status === 'ambiguous') {
    throw new Error(`Ambiguous brand '${trimmed}'. ${resolution.reason}`);
  }

  if (resolution.status === 'canonical' || resolution.status === 'alias') {
    const canonical = resolution.brand;
    const existing =
      (await findBrandByNormalizedNameOrSlug(db, shopId, canonical.name, canonical.slug)) ||
      (await findBrandByNormalizedNameOrSlug(db, shopId, trimmed));
    if (existing) return existing.id;

    const created = await createBrand(db, shopId, {
      name: canonical.name,
      slug: canonical.slug,
    });
    return created.id;
  }

  const existing = await findBrandByNormalizedNameOrSlug(db, shopId, trimmed);
  if (existing) return existing.id;

  const cleanSlug = slugify(trimmed);
  if (!cleanSlug) {
    throw new Error(`Cannot generate valid slug for brand '${trimmed}'`);
  }

  const created = await createBrand(db, shopId, {
    name: trimmed,
    slug: cleanSlug,
  });
  return created.id;
}

export async function resolveCategory(
  db: DbExecutor,
  shopId: string,
  name?: string,
): Promise<string | null> {
  const trimmed = name?.trim();
  if (!trimmed) return null;
  const normalized = trimmed.toLowerCase();

  const matches = await db
    .select({ id: categories.id, scope: categories.scope })
    .from(categories)
    .where(
      and(
        scopedReadFilter(categories.shopId, categories.scope, shopId),
        eq(categories.status, 'active'),
        eq(sql`lower(btrim(${categories.name}))`, normalized),
      ),
    );
  const existing = matches.find((c) => c.scope === 'shop') ?? matches[0];
  if (existing) return existing.id;

  const created = await createCategory(db, shopId, {
    name: trimmed,
    slug: slugify(trimmed) || `category-${Date.now()}`,
  });
  return created.id;
}
