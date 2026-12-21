import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { StorefrontClient, type RequestExecutor } from '@palnadu/api-client/storefront-client';
import type {
  AdminQuotationDetail,
  GuestQuotationDetail,
  PublicProductDto,
  PublicShopProfile,
} from '@palnadu/contracts';
import { QuotationDocument } from '@palnadu/ui/quotation-document';
import { StorefrontProvider } from '../../provider';
import { BasketSuccessView } from './basket-success-view';
import { BasketSubmissionForm } from './basket-submission-form';
import { GuestProfileCard } from './guest-profile-card';
import { GuestQuotationsList } from './guest-quotations-list';
import { PricingDisclosure } from './pricing-disclosure';
import { ProductCard } from './product-card';
import { ProductGallery } from './product-gallery';
import { ProductGalleryZoomModal } from './product-gallery-zoom';
import { StorefrontFooter } from './storefront-footer';
import { StorefrontHeader } from './storefront-header';
import { StorefrontSecondaryDrawer } from './storefront-header-parts';
import { UnlistedItemForm } from './unlisted-item-form';
import {
  isStorefrontPrimaryNavItemActive,
  resolveBottomNavActiveKey,
  STOREFRONT_BOTTOM_NAV_ITEMS,
  STOREFRONT_NAV_ITEMS,
} from './storefront-nav';
import StorefrontHomePage from '../../screens/home';
import CategoriesBrowsePage from '../../screens/categories';
import ProductDetailPage from '../../screens/product';
import GuestQuotationsPage from '../../screens/quotations';
import GuestProfilePage from '../../screens/profile';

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
  it('renders single-row desktop header with Account menu, compact Quote Cart, mobile search trigger, 4-tab mobile bottom nav, and footer links', () => {
    const html = renderToStaticMarkup(wrap(<StorefrontHeader />));
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('Quote Cart');
    expect(html).toContain('Account');
    expect(html).toContain('id="catalogue-search"');
    expect(html).toContain('aria-label="Open shop menu"');
    for (const item of STOREFRONT_NAV_ITEMS) {
      expect(html).toContain(item.label);
    }
    expect(html).toContain('aria-label="Storefront navigation"');
    for (const item of STOREFRONT_BOTTOM_NAV_ITEMS) {
      expect(html).toContain(item.label);
    }
    expect(STOREFRONT_BOTTOM_NAV_ITEMS).toHaveLength(4);

    const drawerHtml = renderToStaticMarkup(
      wrap(
        <StorefrontSecondaryDrawer
          open
          shop={shopFixture}
          displayName="Laptop World"
          onClose={vi.fn()}
        />,
      ),
    );
    expect(drawerHtml).toContain('100 IT Park, Hyderabad');
    expect(drawerHtml).toContain('tel:+919000022222');
    expect(drawerHtml).toContain('quotes@laptopworld.test');
    expect(drawerHtml).toContain('Share Storefront');
    expect(drawerHtml).not.toContain('My Quotations');

    const hrefFn = (subPath: string) => `/s/laptop-world${subPath === '/' ? '' : subPath}`;
    expect(resolveBottomNavActiveKey('/s/laptop-world', '', hrefFn)).toBe('home');
    expect(resolveBottomNavActiveKey('/s/laptop-world/categories', '', hrefFn)).toBe('home');
    expect(resolveBottomNavActiveKey('/s/laptop-world/basket', '', hrefFn)).toBe('basket');
    expect(resolveBottomNavActiveKey('/s/laptop-world/quotations', '', hrefFn)).toBe('quotations');
    expect(resolveBottomNavActiveKey('/s/laptop-world/profile', '', hrefFn)).toBe('profile');

    const homeItem = STOREFRONT_NAV_ITEMS.find((i) => i.key === 'home')!;
    const productsItem = STOREFRONT_NAV_ITEMS.find((i) => i.key === 'products')!;
    expect(
      isStorefrontPrimaryNavItemActive(homeItem, '/s/laptop-world', '/s/laptop-world', false),
    ).toBe(true);
    expect(
      isStorefrontPrimaryNavItemActive(homeItem, '/s/laptop-world', '/s/laptop-world', true),
    ).toBe(false);
    expect(
      isStorefrontPrimaryNavItemActive(
        productsItem,
        '/s/laptop-world',
        '/s/laptop-world/?view=all',
        true,
      ),
    ).toBe(true);

    const footerHtml = renderToStaticMarkup(wrap(<StorefrontFooter />));
    for (const item of STOREFRONT_NAV_ITEMS) {
      expect(footerHtml).toContain(item.label);
    }
    expect(footerHtml).toContain('min-h-[44px]');
  });

  it('renders CategoriesBrowsePage hierarchy without decorative icons or auto-redirect', () => {
    const html = renderToStaticMarkup(
      wrap(
        <CategoriesBrowsePage
          initial={[
            {
              id: '00000000-0000-4000-8000-000000000050',
              name: 'CCTV Cameras',
              slug: 'cctv-cameras',
              parentId: null,
              createdAt: '',
              updatedAt: '',
            },
            {
              id: '00000000-0000-4000-8000-000000000051',
              name: 'Dome Cameras',
              slug: 'dome-cameras',
              parentId: '00000000-0000-4000-8000-000000000050',
              createdAt: '',
              updatedAt: '',
            },
          ]}
        />,
      ),
    );
    expect(html).toContain('CCTV Cameras');
    expect(html).toContain('Dome Cameras');
    expect(html).toContain('View all');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('/s/laptop-world?category=cctv-cameras');
    expect(html).toContain('/s/laptop-world?category=dome-cameras');

    const quotationsHtml = renderToStaticMarkup(wrap(<GuestQuotationsPage />));
    expect(quotationsHtml).toContain('My Quotations');
    expect(quotationsHtml).not.toContain('Contact Details');
    expect(quotationsHtml).not.toContain('History (');

    const discoveryHtml = renderToStaticMarkup(
      wrap(
        <StorefrontHomePage
          initial={{
            categories: [
              {
                id: '00000000-0000-4000-8000-000000000050',
                name: 'Laptops',
                slug: 'laptops',
                parentId: null,
                createdAt: '',
                updatedAt: '',
              },
              {
                id: '00000000-0000-4000-8000-000000000051',
                name: 'Monitors',
                slug: 'monitors',
                parentId: null,
                createdAt: '',
                updatedAt: '',
              },
            ],
            data: { items: [sampleProduct], total: 1 },
          }}
        />,
      ),
    );
    expect(discoveryHtml).toContain('Browse by Category');
    expect(discoveryHtml).toContain('Browse by Brand');
    expect(discoveryHtml).toContain('Recently Added Products');
    expect(discoveryHtml).toContain('Browse All Products');
    expect(discoveryHtml).not.toContain('Product filters');
    expect(discoveryHtml).not.toContain('Sort products');
    expect(discoveryHtml).not.toContain('Featured Products');
    expect(discoveryHtml).not.toContain('Popular Products');

    const listingHtml = renderToStaticMarkup(
      wrap(
        <StorefrontHomePage
          routeState={{
            isListing: true,
            viewAll: true,
            q: '',
            category: '',
            brand: '',
            specs: '',
            sort: 'newest',
            page: 1,
          }}
          initial={{
            categories: [
              {
                id: '00000000-0000-4000-8000-000000000050',
                name: 'Laptops',
                slug: 'laptops',
                parentId: null,
                createdAt: '',
                updatedAt: '',
              },
              {
                id: '00000000-0000-4000-8000-000000000051',
                name: 'Monitors',
                slug: 'monitors',
                parentId: null,
                createdAt: '',
                updatedAt: '',
              },
            ],
            data: { items: [sampleProduct], total: 1 },
          }}
        />,
      ),
    );
    expect(listingHtml).toContain('All Products');
    expect(listingHtml).toContain('Sort products');
    expect(listingHtml).toContain('Product filters');

    const profilePageHtml = renderToStaticMarkup(wrap(<GuestProfilePage />));
    expect(profilePageHtml).toContain('>Profile<');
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
    expect(profileHtml).toContain('Asha Traders');
    expect(profileHtml).toContain('asha@example.test');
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

  it('renders customer-friendly custom product prompt and reuses saved guest details on Step 2', () => {
    const unlistedHtml = renderToStaticMarkup(wrap(<UnlistedItemForm />));
    expect(unlistedHtml).toContain('Can&#x27;t find the product you need?');
    expect(unlistedHtml).toContain('Request a product');
    expect(unlistedHtml).not.toContain('Add unlisted item');

    const step2Html = renderToStaticMarkup(
      wrap(
        <BasketSubmissionForm
          items={[
            {
              productId: sampleProduct.id,
              productName: sampleProduct.name,
              productSlug: sampleProduct.slug,
              model: sampleProduct.model ?? null,
              unit: sampleProduct.unit,
              variantId: null,
              variantModel: null,
              sku: null,
              quantity: 2,
              imageUrl: null,
            },
          ]}
          initialProfile={{
            customerName: 'Asha Traders',
            customerEmail: 'asha@example.test',
            customerPhone: '9876543210',
          }}
          onBack={vi.fn()}
          onSubmit={vi.fn()}
          isSubmitting={false}
          error={null}
        />,
      ),
    );
    expect(step2Html).toContain('Step 2 of 2');
    expect(step2Html).toContain('Asha Traders · asha@example.test · 9876543210');
    expect(step2Html).toContain('Submit Quote Request');
    expect(step2Html).toContain('Edit');
  });

  it('renders product specifications inside the summary column before quantity and actions without duplicate CTAs', () => {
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
    expect(html).toContain('Request Quote');
    expect(html).not.toContain('Add to Quote Cart');
    expect(html).not.toContain('Get Quote');
  });

  it('keeps ProductGallery clean: no counter/magnifier, hides controls for 1 image, separates thumbnails for multiple', () => {
    const singleHtml = renderToStaticMarkup(
      <ProductGallery
        images={[{ url: 'https://example.com/cam1.jpg', altText: 'Front', isPrimary: true }]}
        productName="Dome Camera"
      />,
    );
    expect(singleHtml).toContain('Enlarge Front');
    expect(singleHtml).not.toContain('Previous image');
    expect(singleHtml).not.toContain('View image 1');
    expect(singleHtml).not.toContain('Open enlarged image');

    const multiHtml = renderToStaticMarkup(
      <ProductGallery
        images={[
          { url: 'https://example.com/cam1.jpg', altText: 'Front', isPrimary: true },
          { url: 'https://example.com/cam2.jpg', altText: 'Side', isPrimary: false },
        ]}
        productName="Dome Camera"
      />,
    );
    expect(multiHtml).toContain('Previous image');
    expect(multiHtml).toContain('Next image');
    expect(multiHtml).toContain('View image 1');
    expect(multiHtml).not.toContain('>1/2<');
    expect(multiHtml).not.toContain('Open enlarged image');
    expect(multiHtml).not.toContain('bottom-2 z-10');
  });

  it('renders GuestQuotationsList with directly selectable rows and progressive disclosure', () => {
    const sampleQuotes: GuestQuotationDetail[] = [
      {
        id: '00000000-0000-4000-8000-000000000077',
        referenceNumber: 'ENQ-20261219-TEST',
        customerName: 'Asha Traders',
        customerEmail: 'asha@example.test',
        customerPhone: '9876543210',
        customerNotes: null,
        status: 'delivered',
        revisionNumber: 1,
        expectedResponseText: null,
        createdAt: '2026-12-19T10:00:00.000Z',
        requestedItems: [
          {
            id: '00000000-0000-4000-8000-000000000078',
            itemType: 'catalogue',
            productName: '16ch SMPS',
            variantModel: null,
            sku: null,
            unit: 'piece',
            quantity: 2,
            requestedSpecs: null,
            pricingStatus: 'quoted',
          },
        ],
        issuedDocument: null,
      },
    ];
    const html = renderToStaticMarkup(
      <GuestQuotationsList
        quotations={sampleQuotes}
        sharingId={null}
        getPdfUrl={(id) => `/pdf/${id}`}
        onSelect={vi.fn()}
        onShare={vi.fn()}
      />,
    );
    expect(html).toContain('ENQ-20261219-TEST');
    expect(html).toContain('More actions for ENQ-20261219-TEST');
    expect(html).not.toContain('>Details<');
  });

  it('renders ProductGalleryZoomModal as clean tap-to-dismiss preview without visible Close/Back buttons or header title', () => {
    const html = renderToStaticMarkup(
      <ProductGalleryZoomModal
        open
        images={[
          { url: 'https://example.com/cam1.jpg', altText: 'Front' },
          { url: 'https://example.com/cam2.jpg', altText: 'Side' },
        ]}
        productName="Long Dome Camera Name"
        activeIndex={0}
        onSelectIndex={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(html).toContain('press Escape to close');
    expect(html).not.toContain('<h2');
    expect(html).not.toContain('>Close<');
    expect(html).not.toContain('Tap to');
    expect(html).toContain('View image 1');
    expect(html).toContain('View image 2');
  });

  it('truncates long quotation item names on mobile while keeping full name for printable table', () => {
    const doc: AdminQuotationDetail = {
      id: '00000000-0000-4000-8000-000000000090',
      shopId: '00000000-0000-4000-8000-000000000001',
      referenceNumber: 'ENQ-20261220-TEST',
      customerName: 'Asha Traders',
      customerEmail: 'asha@example.test',
      customerPhone: null,
      customerNotes: null,
      status: 'delivered',
      revisionNumber: 1,
      subtotalPaise: 400000,
      discountTotalPaise: 0,
      grandTotalPaise: 400000,
      expectedResponseText: null,
      createdAt: '2026-12-20T10:00:00.000Z',
      updatedAt: '2026-12-20T10:00:00.000Z',
      companySnapshot: null,
      items: [
        {
          id: '00000000-0000-4000-8000-000000000099',
          itemType: 'catalogue',
          productName: 'CP Plus 2.4MP 1920x1080p IR Dome Camera with 30m IR Range Extra Long',
          variantModel: 'CP-URC-DC24PL3C',
          sku: 'CAM-24',
          unit: 'piece',
          quantity: 2,
          mrpPaise: 220000,
          offerPricePaise: 200000,
          discountAmountPaise: 0,
          finalUnitPricePaise: 200000,
          lineTotalPaise: 400000,
          pricingStatus: 'quoted',
          requestedSpecs: null,
        },
      ],
      revisions: [],
    };
    const html = renderToStaticMarkup(<QuotationDocument quotation={doc} companyProfile={null} />);
    expect(html).toContain('Full details');
    expect(html).toContain('CP Plus 2.4MP 1920x1080p IR Dome Camera…');
    expect(html).toContain('CP Plus 2.4MP 1920x1080p IR Dome Camera with 30m IR Range Extra Long');
  });
});
