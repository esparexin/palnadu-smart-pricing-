import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlatformHomePage, platformMetadata, platformSitemap } from './platform';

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

  it('renders SmartQuote — Powered by Palnadu.dev branding, Before vs After comparison, and FAQPage JSON-LD', () => {
    const html = renderToStaticMarkup(<PlatformHomePage />);
    expect(html).toContain('SmartQuote — Powered by Palnadu.dev');
    expect(html).toContain('Before SmartQuote vs. After SmartQuote');
    expect(html).toContain('Frequently Asked Questions');
    expect(html).toContain('Register Your Shop');
    expect(html).toContain('FAQPage');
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
