import React from 'react';
import type { Metadata, MetadataRoute } from 'next';
import { StorefrontClient } from '@palnadu/api-client/storefront-client';
import {
  PublicShopListResponseSchema,
  SlugSchema,
  type PublicShopSummary,
} from '@palnadu/contracts';
import { SMARTQUOTE_BRAND } from '@palnadu/contracts/brand';
import {
  FAQ_ITEMS,
  GETTING_STARTED_STEPS,
  WORKFLOW_STEPS,
  type WorkflowStep,
} from '@palnadu/ui/smartquote-content';
import { SmartQuotePageShell } from '@palnadu/ui/smartquote-shell';
import {
  SmartQuoteAboutPage,
  SmartQuoteContactPage,
  SmartQuoteSupportPage,
} from '@palnadu/ui/smartquote-info-pages';
import { SmartQuoteLanding } from '@palnadu/ui/smartquote-landing';
import { StorefrontsDirectory } from '../screens/storefronts-directory';
import { appendShopSitemapUrls } from './catalogue';
import { itemList, JsonLd } from './schema';
import { isStorefrontIndexable, metadataFor, publicOrigin } from './site';

export const PLATFORM_PUBLIC_PATHS = [
  '/',
  '/about',
  '/contact',
  '/support',
  '/privacy',
  '/terms',
  '/storefronts',
] as const;

export function platformMetadata(path: string, heading: string, description: string): Metadata {
  return metadataFor(path, heading, description);
}

export async function readPublicShops(): Promise<{
  shops: PublicShopSummary[];
  unavailable: boolean;
}> {
  const base =
    process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:3001';
  const client = new StorefrontClient({
    async request<T>(endpoint: string): Promise<T> {
      const response = await fetch(base.replace(/\/$/, '') + endpoint, {
        next: { revalidate: 30, tags: ['catalogue'] },
        credentials: 'omit',
        redirect: 'error',
        signal: AbortSignal.timeout(2000),
      });
      if (!response.ok) throw new Error('Public shop directory unavailable');
      return response.json();
    },
  });

  try {
    const res = PublicShopListResponseSchema.parse(await client.listPublicShops());
    return { shops: res.items, unavailable: false };
  } catch {
    return { shops: [], unavailable: true };
  }
}

function organizationNode(origin: string) {
  return {
    '@type': 'Organization',
    name: SMARTQUOTE_BRAND.fullTitle,
    url: origin,
    email: SMARTQUOTE_BRAND.contactEmail,
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: SMARTQUOTE_BRAND.supportEmail,
    },
  };
}

function faqSchemaNode() {
  return {
    '@type': 'FAQPage',
    mainEntity: FAQ_ITEMS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

function howToSchemaNode(name: string, steps: readonly WorkflowStep[]) {
  return {
    '@type': 'HowTo',
    name,
    step: steps.map((item, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: item.title,
      text: item.description,
    })),
  };
}

export function PlatformHomePage() {
  const origin = publicOrigin();
  return (
    <SmartQuotePageShell currentPath="/">
      {origin && (
        <JsonLd
          nodes={[
            {
              '@type': 'WebSite',
              name: SMARTQUOTE_BRAND.fullTitle,
              url: origin,
              description: SMARTQUOTE_BRAND.description,
            },
            organizationNode(origin),
            {
              '@type': 'SoftwareApplication',
              name: SMARTQUOTE_BRAND.fullTitle,
              applicationCategory: 'BusinessApplication',
              operatingSystem: 'Web',
              description: SMARTQUOTE_BRAND.description,
              url: origin,
            },
          ]}
        />
      )}
      <SmartQuoteLanding />
    </SmartQuotePageShell>
  );
}

export function PlatformAboutPage() {
  const origin = publicOrigin();
  return (
    <SmartQuotePageShell currentPath="/about">
      {origin && (
        <JsonLd
          nodes={[
            {
              '@type': 'AboutPage',
              name: `About Us | ${SMARTQUOTE_BRAND.fullTitle}`,
              url: `${origin}/about`,
            },
            organizationNode(origin),
            howToSchemaNode('How SmartQuote Works', WORKFLOW_STEPS),
            itemList(
              [
                { name: 'Home', url: origin },
                { name: 'About Us', url: `${origin}/about` },
              ],
              'BreadcrumbList',
            ),
          ]}
        />
      )}
      <SmartQuoteAboutPage />
    </SmartQuotePageShell>
  );
}

export function PlatformContactPage() {
  const origin = publicOrigin();
  return (
    <SmartQuotePageShell currentPath="/contact">
      {origin && (
        <JsonLd
          nodes={[
            {
              '@type': 'ContactPage',
              name: `Contact Us | ${SMARTQUOTE_BRAND.fullTitle}`,
              url: `${origin}/contact`,
            },
            organizationNode(origin),
            faqSchemaNode(),
            itemList(
              [
                { name: 'Home', url: origin },
                { name: 'Contact Us', url: `${origin}/contact` },
              ],
              'BreadcrumbList',
            ),
          ]}
        />
      )}
      <SmartQuoteContactPage />
    </SmartQuotePageShell>
  );
}

export function PlatformSupportPage() {
  const origin = publicOrigin();
  return (
    <SmartQuotePageShell currentPath="/support">
      {origin && (
        <JsonLd
          nodes={[
            howToSchemaNode('Getting Started with SmartQuote', GETTING_STARTED_STEPS),
            itemList(
              [
                { name: 'Home', url: origin },
                { name: 'Support', url: `${origin}/support` },
              ],
              'BreadcrumbList',
            ),
          ]}
        />
      )}
      <SmartQuoteSupportPage />
    </SmartQuotePageShell>
  );
}

export async function StorefrontsDirectoryPage() {
  const { shops, unavailable } = await readPublicShops();
  return <StorefrontsDirectory shops={shops} unavailable={unavailable} />;
}

export async function platformSitemap(): Promise<MetadataRoute.Sitemap> {
  const origin = publicOrigin();
  if (!origin || !isStorefrontIndexable()) return [];
  const urls = new Set<string>(PLATFORM_PUBLIC_PATHS.map((path) => origin + path));

  try {
    const { shops, unavailable } = await readPublicShops();
    if (!unavailable) {
      for (const shop of shops) {
        if (!SlugSchema.safeParse(shop.slug).success) continue;
        try {
          await appendShopSitemapUrls(urls, origin, shop.slug, false);
        } catch {
          // Skip unavailable individual shop catalogue without breaking platform sitemap
        }
      }
    }
  } catch {
    return Array.from(urls, (url) => ({ url }));
  }

  return Array.from(urls, (url) => ({ url }));
}
