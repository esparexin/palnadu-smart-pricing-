import type { Metadata, MetadataRoute } from 'next';
import type { PublicProductDto } from '@palnadu/contracts';

export const siteName = 'Palnadu Smart Pricing';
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

export function robots(): MetadataRoute.Robots {
  const origin = publicOrigin();
  return {
    // Crawlers need access to the noindex directive on private pages.
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: origin ? origin + '/sitemap.xml' : undefined,
  };
}

export function productImage(product: PublicProductDto, origin: string) {
  const image = product.images.find((item) => item.isPrimary) ?? product.images[0];
  if (!image?.url || !URL.canParse(image.url, origin)) return;
  const url = new URL(image.url, origin);
  if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  return undefined;
}

export function metadataFor(
  path: string,
  heading: string,
  description: string,
  product?: PublicProductDto,
): Metadata {
  const title = heading + ' | ' + siteName;
  const origin = publicOrigin();
  if (!origin) return { title, description, ...privateMetadata };
  const url = origin + path;
  const images = [(product && productImage(product, origin)) || origin + '/social-card'];
  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName, url, title, description, images },
    twitter: { card: 'summary_large_image', title, description, images },
    verification:
      path === '/'
        ? {
            google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
            other: process.env.BING_SITE_VERIFICATION
              ? { 'msvalidate.01': process.env.BING_SITE_VERIFICATION }
              : undefined,
          }
        : undefined,
  };
}
