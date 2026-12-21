import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  PlatformAboutPage,
  PlatformContactPage,
  PlatformHomePage,
  platformMetadata,
  platformSitemap,
} from './platform';

const origin = 'https://smartquote.example.test';
const fetchMock = vi.fn();

describe('SmartQuote platform landing & SEO', () => {
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('PUBLIC_APP_URL', origin);
    vi.stubEnv('API_INTERNAL_URL', 'http://127.0.0.1:3001');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('renders Home, About Us, and Contact Us with responsive Sign In and Contact Us FAQs/JSON-LD', () => {
    const html = renderToStaticMarkup(<PlatformHomePage />);
    expect(html).toContain('SmartQuote — Powered by Palnadu.dev');
    expect(html).toContain('Before SmartQuote vs. After SmartQuote');
    expect(html).toContain('Register Your Shop');
    expect(html).toContain('WebSite');
    expect(html).not.toContain('FAQPage');
    expect(html).not.toContain('Frequently Asked Questions');
    expect(html.match(/>Sign In</g)?.length).toBe(2);

    const aboutHtml = renderToStaticMarkup(<PlatformAboutPage />);
    expect(aboutHtml).toContain('AboutPage');
    expect(aboutHtml).toContain('HowTo');
    expect(aboutHtml).toContain('BreadcrumbList');

    const contactHtml = renderToStaticMarkup(<PlatformContactPage />);
    expect(contactHtml).toContain('ContactPage');
    expect(contactHtml).toContain('FAQPage');
    expect(contactHtml).toContain('Frequently Asked Questions');
    expect(contactHtml).toContain('BreadcrumbList');
  });

  it('generates canonical metadata and platform sitemap URLs under /s/<shopSlug>', async () => {
    const meta = platformMetadata('/', 'Home', 'Desc');
    expect(meta.alternates?.canonical).toBe(`${origin}/`);
    expect(meta.title).toBe('Home | SmartQuote — Powered by Palnadu.dev');

    fetchMock.mockRejectedValueOnce(new Error('offline'));
    const offlineUrls = await platformSitemap();
    expect(offlineUrls.map((u) => u.url)).toContain(`${origin}/`);
    expect(offlineUrls.map((u) => u.url)).toContain(`${origin}/privacy`);
    expect(offlineUrls.map((u) => u.url)).toContain(`${origin}/terms`);
    expect(offlineUrls.map((u) => u.url)).toContain(`${origin}/storefronts`);

    fetchMock
      .mockResolvedValueOnce(
        Response.json({
          items: [
            {
              slug: 'palnadu-default',
              name: 'Palnadu',
              isDefault: true,
              updatedAt: '2026-01-01T00:00:00Z',
            },
          ],
        }),
      )
      .mockResolvedValueOnce(Response.json([]))
      .mockResolvedValueOnce(Response.json({ items: [], total: 0 }));
    const liveUrls = await platformSitemap();
    expect(liveUrls.map((u) => u.url)).toContain(`${origin}/s/palnadu-default`);
    expect(liveUrls.map((u) => u.url)).not.toContain(`${origin}/products/camera`);
  });
});
