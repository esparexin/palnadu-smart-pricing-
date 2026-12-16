import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { PublicShopProfile } from '@palnadu/contracts';
import { BasketProvider } from './basket-context';
import { ShopProvider, resolveShopPath } from './shop-context';
import { StorefrontHeader } from '../components/storefront/storefront-header';
import { StorefrontFooter } from '../components/storefront/storefront-footer';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/s/laptop-world',
}));

const shopFixture: PublicShopProfile = {
  id: '00000000-0000-4000-8000-000000000030',
  slug: 'laptop-world',
  name: 'Laptop World Pvt Ltd',
  isDefault: false,
  tradingName: 'Laptop World',
  registeredAddress: '100 IT Park, Hyderabad',
  contactEmail: 'quotes@laptopworld.test',
  contactPhone: '+91 90000 22222',
  websiteUrl: 'https://laptopworld.test',
  logoUrl: 'https://cdn.example.test/laptop-world.png',
};

describe('ShopContext & Storefront Branding', () => {
  it('resolves shop-scoped sub-paths without losing root or query paths', () => {
    expect(resolveShopPath(undefined, '/')).toBe('/');
    expect(resolveShopPath(undefined, '/basket')).toBe('/basket');
    expect(resolveShopPath('laptop-world', '/')).toBe('/s/laptop-world');
    expect(resolveShopPath('laptop-world', '/?focus=search')).toBe('/s/laptop-world?focus=search');
    expect(resolveShopPath('laptop-world', '/products/thinkpad')).toBe(
      '/s/laptop-world/products/thinkpad',
    );
    expect(resolveShopPath('laptop-world', '/quotations')).toBe('/s/laptop-world/quotations');
  });

  it('renders independent shop logo, display name, address, and /s/<slug> links', () => {
    const html = renderToStaticMarkup(
      <ShopProvider shopSlug="laptop-world" shop={shopFixture}>
        <BasketProvider shopSlug="laptop-world">
          <StorefrontHeader />
          <StorefrontFooter />
        </BasketProvider>
      </ShopProvider>,
    );

    expect(html).toContain('Laptop World');
    expect(html).toContain('https://cdn.example.test/laptop-world.png');
    expect(html).toContain('href="/s/laptop-world"');
    expect(html).toContain('href="/s/laptop-world/categories"');
    expect(html).toContain('href="/s/laptop-world/basket"');
    expect(html).toContain('href="/s/laptop-world/quotations"');
    expect(html).toContain('100 IT Park, Hyderabad');
    expect(html).toContain('quotes@laptopworld.test');
    expect(html).toContain('+91 90000 22222');
  });
});
