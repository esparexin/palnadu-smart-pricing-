import type { Metadata, MetadataRoute } from 'next';
import type { PublicProductDto, PublicShopProfile } from '@palnadu/contracts';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';

export const siteName = SMARTQUOTE_BRAND.fullTitle;
export const privateMetadata: Metadata = {
  title: siteName,
  robots: { index: false, follow: false },
};

export function publicOrigin(raw = process.env.PUBLIC_APP_URL) {
  if (!raw || !URL.canParse(raw)) return;
  const url = new URL(raw);
  if (url.protocol !== 'https:' || url.username || url.password || url.href !== url.origin + '/')
    return;
  return url.origin;
}

export function isStorefrontIndexable(): boolean {
  return process.env.STOREFRONT_INDEXABLE !== 'false';
}

export function robots(): MetadataRoute.Robots {
  const origin = publicOrigin();
  if (!isStorefrontIndexable()) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    // Crawlers need access to the noindex directive on private pages.
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/admin/',
        '/login',
        '/register',
        '/forgot-password',
        '/reset-password',
        '/verify-email',
        '/onboarding',
      ],
    },
    sitemap: origin ? origin + '/sitemap.xml' : undefined,
  };
}

export function safeHttpsUrl(raw: string | null | undefined, origin: string) {
  if (!raw || !URL.canParse(raw, origin)) return undefined;
  const url = new URL(raw, origin);
  if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  return undefined;
}

export function productImage(product: PublicProductDto, origin: string) {
  const image = product.images.find((item) => item.isPrimary) ?? product.images[0];
  return safeHttpsUrl(image?.url, origin);
}

function resolveSocialImages(
  origin: string,
  product?: PublicProductDto,
  shop?: PublicShopProfile | null,
): string[] {
  const productUrl = product ? productImage(product, origin) : undefined;
  if (productUrl) return [productUrl];
  const shopLogo = product ? undefined : safeHttpsUrl(shop?.logoUrl, origin);
  if (shopLogo) return [shopLogo];
  const fallback =
    shop && !shop.isDefault
      ? `${origin}/social-card?shopSlug=${encodeURIComponent(shop.slug)}`
      : `${origin}/social-card`;
  return [fallback];
}

function rootVerification(path: string): Metadata['verification'] {
  if (path !== '/') return undefined;
  return {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION
      ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION }
      : undefined,
  };
}

export function metadataFor(
  path: string,
  heading: string,
  description: string,
  product?: PublicProductDto,
  shop?: PublicShopProfile | null,
): Metadata {
  const brandName = shop?.tradingName ?? shop?.name ?? siteName;
  const title = `${heading} | ${brandName}`;
  const origin = publicOrigin();
  if (!origin || !isStorefrontIndexable()) {
    return { ...privateMetadata, title, description };
  }
  const url = origin + path;
  const images = resolveSocialImages(origin, product, shop);
  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: brandName, url, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images },
    verification: rootVerification(path),
  };
}
