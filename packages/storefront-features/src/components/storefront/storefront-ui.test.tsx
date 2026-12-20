import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { StorefrontClient, type RequestExecutor } from '@palnadu/api-client/storefront-client';
import type { PublicProductDto, PublicShopProfile } from '@palnadu/contracts';
import { StorefrontProvider } from '../../provider';
import { BasketSuccessView } from './basket-success-view';
import { GuestProfileCard } from './guest-profile-card';
import { PricingDisclosure } from './pricing-disclosure';
import { ProductCard } from './product-card';
import { StorefrontFooter } from './storefront-footer';
import { StorefrontHeader } from './storefront-header';
import { STOREFRONT_NAV_ITEMS } from './storefront-nav';
import StorefrontHomePage from '../../screens/home';
import ProductDetailPage from '../../screens/product';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/s/laptop-world',
  useParams: () => ({ slug: 'thinkpad-e14' }),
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
  logoUrl: null,
};

const sampleProduct: PublicProductDto = {
  id: '00000000-0000-4000-8000-000000000099',
  slug: 'thinkpad-e14',
  name: 'ThinkPad E14 Gen 6',
  unit: 'piece',
  images: [],
  categories: [
    {
      id: '00000000-0000-4000-8000-000000000050',
      name: 'Laptops',
      slug: 'laptops',
      parentId: null,
      createdAt: '',
      updatedAt: '',
    },
  ],
  variants: [],
  specifications: {},
  description: 'Verbose catalogue description that should not clutter list cards',
  brand: {
    id: '00000000-0000-4000-8000-000000000060',
    name: 'Lenovo',
    slug: 'lenovo',
  },
  model: '21M7',
};

const client = new StorefrontClient(vi.fn() as unknown as RequestExecutor);

function wrap(children: React.ReactNode) {
  return (
    <StorefrontProvider client={client} shopSlug="laptop-world" shop={shopFixture}>
      {children}
    </StorefrontProvider>
  );
}

describe('Simplified storefront UI components', () => {
  it('renders single-row header and footer from shared STOREFRONT_NAV_ITEMS with 44px footer links', () => {
    const html = renderToStaticMarkup(wrap(<StorefrontHeader />));
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('Quote Cart');
    expect(html).toContain('Profile (Guest)');
    for (const item of STOREFRONT_NAV_ITEMS) {
      expect(html).toContain(item.label);
    }
    expect(html).toContain('aria-label="Open navigation menu"');

    const footerHtml = renderToStaticMarkup(wrap(<StorefrontFooter />));
    for (const item of STOREFRONT_NAV_ITEMS) {
      expect(footerHtml).toContain(item.label);
    }
    expect(footerHtml).toContain('min-h-[44px]');
  });

  it('keeps ProductCard compact without description paragraphs or repeated disclosure copy', () => {
    const html = renderToStaticMarkup(wrap(<ProductCard product={sampleProduct} />));
    expect(html).toContain('ThinkPad E14 Gen 6');
    expect(html).toContain('Lenovo · Laptops');
    expect(html).toContain('Add to Quote');
    expect(html).not.toContain('Verbose catalogue description');
    expect(html).not.toContain('Indicative quotation price');
    expect(html).not.toContain('View Specs');
  });

  it('renders compact PricingDisclosure and collapsible details', () => {
    const compact = renderToStaticMarkup(<PricingDisclosure variant="compact" />);
    expect(compact).toContain('Price shared by official quote.');

    const primary = renderToStaticMarkup(<PricingDisclosure variant="primary" />);
    expect(primary).toContain('<details');
    expect(primary).toContain('Details');
  });

  it('renders compact collapsed GuestProfileCard and concise BasketSuccessView', () => {
    const profileHtml = renderToStaticMarkup(
      wrap(
        <GuestProfileCard
          profile={{
            customerName: 'Asha Traders',
            customerEmail: 'asha@example.test',
            customerPhone: null,
          }}
          onProfileChange={vi.fn()}
        />,
      ),
    );
    expect(profileHtml).toContain('Asha Traders · asha@example.test');
    expect(profileHtml).toContain('aria-expanded="false"');

    const successHtml = renderToStaticMarkup(
      wrap(
        <BasketSuccessView
          referenceNumber="SQ-2026-001"
          createdAt="2026-12-16T10:00:00.000Z"
          status="submitted"
          onNewEnquiry={vi.fn()}
        />,
      ),
    );
    expect(successHtml).toContain('Quote Request Sent');
    expect(successHtml).toContain('SQ-2026-001');
    expect(successHtml).toContain('View Quotations');
  });

  it('avoids dead bottom padding on StorefrontHomePage when basket is empty', () => {
    const html = renderToStaticMarkup(
      wrap(
        <StorefrontHomePage
          initial={{
            products: [sampleProduct],
            total: 1,
            categories: [],
            brands: [],
          }}
        />,
      ),
    );
    expect(html).not.toContain('pb-20');
    expect(html).not.toContain('Review Quote Cart');
  });

  it('renders product specifications inside the summary column before quantity and actions', () => {
    const html = renderToStaticMarkup(
      wrap(
        <ProductDetailPage
          initial={{
            ...sampleProduct,
            specifications: {
              'camera-shape': 'dome',
              'camera-connectivity': 'bnc',
            },
          }}
        />,
      ),
    );
    const specsIndex = html.indexOf('Specifications');
    const qtyIndex = html.indexOf('Quantity (piece)');
    expect(specsIndex).toBeGreaterThan(-1);
    expect(qtyIndex).toBeGreaterThan(specsIndex);
    expect(html).toContain('Camera Type');
    expect(html).toContain('Wired (BNC)');
  });
});
