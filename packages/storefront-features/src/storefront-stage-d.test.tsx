import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { parseStorefrontCatalogueRouteState, type CategoryResponse } from '@palnadu/contracts';
import { StorefrontClient, type RequestExecutor } from '@palnadu/api-client/storefront-client';
import { CustomerAddressFields } from '@palnadu/ui/customer-address-fields';
import { NotificationProvider } from '@palnadu/ui/notification-context';
import { QuotationBillTo } from '@palnadu/ui/quotation-document-sections';
import { DiscoveryCategorySection } from './components/storefront/discovery-sections';
import { BasketAddressSection } from './components/storefront/basket-address-section';
import { StorefrontProvider } from './provider';
import StorefrontHomePage from './screens/home';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/s/laptop-world',
}));

describe('Stage D Storefront Discovery & Customer Quotation Address UI', () => {
  it('renders structured CustomerAddressFields and collapsible BasketAddressSection', () => {
    const html = renderToStaticMarkup(
      <NotificationProvider>
        <CustomerAddressFields
          idPrefix="test-addr"
          value={{
            line1: 'Plot 7, Auto Nagar',
            line2: '',
            city: 'Guntur',
            state: 'Andhra Pradesh',
            postalCode: '522001',
            country: 'India',
            landmark: '',
          }}
          onChange={vi.fn()}
        />
      </NotificationProvider>,
    );
    expect(html).toContain('Street / Site Address Line 1');
    expect(html).toContain('Plot 7, Auto Nagar');
    expect(html).toContain('Postal / PIN Code');

    const basketAddrHtml = renderToStaticMarkup(
      <BasketAddressSection
        value={{
          line1: 'Site 10',
          line2: '',
          city: 'Vijayawada',
          state: 'Andhra Pradesh',
          postalCode: '520001',
          country: 'India',
          landmark: '',
        }}
        errors={{}}
        disabled={false}
        onChange={vi.fn()}
      />,
    );
    expect(basketAddrHtml).toContain('Quotation / Installation Site Address (optional)');
    expect(basketAddrHtml).toContain('Site 10');
  });

  it('renders customerAddress in QuotationBillTo across print/desktop and mobile summary', () => {
    const html = renderToStaticMarkup(
      <QuotationBillTo
        quotation={{
          id: '00000000-0000-4000-8000-000000000001',
          referenceNumber: 'ENQ-2026-ADDR1',
          customerName: 'Sri Balaji Infra',
          customerEmail: 'ops@balaji.example',
          customerPhone: '+919876543210',
          customerAddress: {
            line1: 'NH-16 Industrial Corridor',
            city: 'Guntur',
            state: 'Andhra Pradesh',
            postalCode: '522001',
            country: 'India',
          },
          customerNotes: 'Gate 2 delivery',
          status: 'issued',
          revisionNumber: 1,
          deliveryStatus: 'not_applicable',
          subtotalPaise: 10000,
          discountTotalPaise: 0,
          grandTotalPaise: 10000,
          items: [],
          createdAt: '2026-01-01T00:00:00.000Z',
          updatedAt: '2026-01-01T00:00:00.000Z',
        }}
      />,
    );
    expect(html).toContain('Sri Balaji Infra');
    expect(html).toContain('Quotation / Site Address');
    expect(html).toContain('NH-16 Industrial Corridor');
    expect(html).toContain('Guntur, Andhra Pradesh - 522001, India');
  });

  it('renders real configured category images without inventing fallback images', () => {
    const categories: CategoryResponse[] = [
      {
        id: '00000000-0000-4000-8000-000000000011',
        name: 'CCTV Cameras',
        slug: 'cctv-cameras',
        parentId: null,
        imageUrl: 'https://cdn.example.com/cats/cctv.png',
        description: 'Indoor and outdoor security cameras',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      {
        id: '00000000-0000-4000-8000-000000000012',
        name: 'Cables',
        slug: 'cables',
        parentId: null,
        imageUrl: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ];
    const html = renderToStaticMarkup(
      <DiscoveryCategorySection categories={categories} href={(p) => p} />,
    );
    expect(html).toContain('https://cdn.example.com/cats/cctv.png');
    expect(html).toContain('Indoor and outdoor security cameras');
    expect(html).toContain('Cables');
    // Only the category with a configured imageUrl renders an <img>
    expect(html.match(/<img /g)?.length ?? 0).toBe(1);
  });

  it('renders contextual listing (not discovery home) when SSR deep-link has ?q= search query', () => {
    const client = new StorefrontClient(vi.fn() as unknown as RequestExecutor);
    const html = renderToStaticMarkup(
      <StorefrontProvider client={client} shopSlug="laptop-world" shop={null}>
        <StorefrontHomePage routeState={parseStorefrontCatalogueRouteState({ q: 'dome' })} />
      </StorefrontProvider>,
    );
    expect(html).not.toContain('Browse by Category');
    expect(html).toContain('Newest First');
  });
});
