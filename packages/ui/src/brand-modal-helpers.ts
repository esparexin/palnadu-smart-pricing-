import { validateSlug, type BrandResponse } from '@palnadu/contracts';

export type BrandValues = { name: string; slug: string };
export const BRAND_FIELD_IDS = { name: 'brand-name', slug: 'brand-slug' } as const;
export const BRAND_VALIDATORS = {
  name: (v: BrandValues) => (v.name.trim() ? null : 'Brand name is required.'),
  slug: (v: BrandValues) => validateSlug(v.slug),
};

export function parseAliasesCsv(raw: string): string[] {
  const seen = new Map<string, string>();
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) seen.set(key, trimmed);
  }
  return Array.from(seen.values()).slice(0, 50);
}

export function isBrandDirty(
  brand: BrandResponse | null | undefined,
  name: string,
  slug: string,
  aliasesCsv: string,
  initialAliases: string,
): boolean {
  return (
    name !== (brand?.name ?? '') || slug !== (brand?.slug ?? '') || aliasesCsv !== initialAliases
  );
}
