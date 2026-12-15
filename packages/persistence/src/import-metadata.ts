import { resolveCanonicalBrand } from '@palnadu/contracts';
import type { DbExecutor } from './client.js';
import { createBrand, findBrandByNormalizedNameOrSlug } from './catalogue-brands.js';
import { createCategory, findCategoryByNormalizedNameOrSlug } from './catalogue-categories.js';
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export async function resolveBrand(db: DbExecutor, name?: string): Promise<string | null> {
  const trimmed = name?.trim();
  if (!trimmed) return null;

  const resolution = resolveCanonicalBrand(trimmed);

  if (resolution.status === 'ambiguous') {
    throw new Error(`Ambiguous brand '${trimmed}'. ${resolution.reason}`);
  }

  if (resolution.status === 'canonical' || resolution.status === 'alias') {
    const canonical = resolution.brand;
    const existing =
      (await findBrandByNormalizedNameOrSlug(db, canonical.name, canonical.slug)) ||
      (await findBrandByNormalizedNameOrSlug(db, trimmed));

    if (existing) return existing.id;

    const created = await createBrand(db, {
      name: canonical.name,
      slug: canonical.slug,
    });
    return created.id;
  }

  const existing = await findBrandByNormalizedNameOrSlug(db, trimmed);
  if (existing) return existing.id;

  const cleanSlug = slugify(trimmed);
  if (!cleanSlug) {
    throw new Error(`Cannot generate valid slug for brand '${trimmed}'`);
  }

  const created = await createBrand(db, {
    name: trimmed,
    slug: cleanSlug,
  });
  return created.id;
}

export async function resolveCategory(db: DbExecutor, name?: string): Promise<string | null> {
  if (!name) return null;
  const existing = await findCategoryByNormalizedNameOrSlug(db, name);
  if (existing) return existing.id;
  const created = await createCategory(db, {
    name,
    slug: slugify(name) || 'category-' + Date.now(),
  });
  return created.id;
}
