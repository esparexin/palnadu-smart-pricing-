'use client';

import React, { useState } from 'react';
import { CANONICAL_BRANDS, resolveCanonicalBrand } from '@palnadu/contracts';

export interface BrandLogoProps {
  slug: string;
  name: string;
  className?: string;
  fallbackClassName?: string;
}

const KNOWN_BRAND_SLUGS: ReadonlySet<string> = new Set(CANONICAL_BRANDS.map((b) => b.slug));

function resolveLogoSlug(slug: string, name: string): string | null {
  const normalizedSlug = slug.trim().toLowerCase();
  if (KNOWN_BRAND_SLUGS.has(normalizedSlug)) return normalizedSlug;
  const bySlug = resolveCanonicalBrand(normalizedSlug);
  if (bySlug.status === 'canonical' || bySlug.status === 'alias') return bySlug.brand.slug;
  const byName = resolveCanonicalBrand(name);
  if (byName.status === 'canonical' || byName.status === 'alias') return byName.brand.slug;
  return null;
}

export function BrandLogo({
  slug,
  name,
  className = 'h-6 w-auto max-w-[120px] object-contain',
  fallbackClassName = 'inline-flex items-center text-xs font-semibold text-slate-800',
}: BrandLogoProps) {
  const [hasError, setHasError] = useState(false);
  const resolvedSlug = resolveLogoSlug(slug, name);

  if (!resolvedSlug || hasError) {
    return React.createElement('span', { className: fallbackClassName }, name);
  }

  return React.createElement('img', {
    src: `/brands/${resolvedSlug}.svg`,
    alt: `${name} logo`,
    loading: 'lazy',
    decoding: 'async',
    onError: () => setHasError(true),
    className,
  });
}
