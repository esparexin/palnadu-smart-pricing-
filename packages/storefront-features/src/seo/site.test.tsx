import { afterEach, expect, it, vi } from 'vitest';
import { metadataFor, publicOrigin, robots } from './site';

afterEach(() => {
  vi.unstubAllEnvs();
});

it('publishes canonical and social URLs only for a configured HTTPS origin', () => {
  for (const value of [
    '',
    'http://localhost',
    'https://user@example.test',
    'https://shop.test/path',
    'javascript:alert(1)',
  ])
    expect(publicOrigin(value)).toBeUndefined();
  vi.stubEnv('PUBLIC_APP_URL', '');
  expect(metadataFor('/', 'Catalogue', 'Products')).toMatchObject({ robots: { index: false } });
  expect(robots().sitemap).toBeUndefined();
  vi.stubEnv('PUBLIC_APP_URL', 'https://shop.test/');
  vi.stubEnv('GOOGLE_SITE_VERIFICATION', 'g');
  vi.stubEnv('BING_SITE_VERIFICATION', 'b');
  expect(metadataFor('/', 'Catalogue', 'Products')).toMatchObject({
    alternates: { canonical: 'https://shop.test/' },
    openGraph: { url: 'https://shop.test/' },
    verification: { google: 'g', other: { 'msvalidate.01': 'b' } },
  });
  expect(robots().sitemap).toBe('https://shop.test/sitemap.xml');
});
