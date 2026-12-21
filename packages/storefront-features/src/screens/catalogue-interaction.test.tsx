import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { StorefrontClient, type RequestExecutor } from '@palnadu/api-client/storefront-client';
import { StorefrontProvider } from '../provider';
import { CatalogueFilterDialog } from '../components/storefront/catalogue-filter-dialog';
import { ActiveFiltersBar, CatalogueFilterTrigger } from '../components/storefront/product-filters';
import { StorefrontHeaderSearch } from '../components/storefront/storefront-header-search';
import { CatalogueInlineSearch } from '../components/storefront/catalogue-inline-search';
import { CatalogueSortControl } from '../components/storefront/catalogue-sort-control';
import { StorefrontSearchOverlay } from '../components/storefront/storefront-search-overlay';
import { CatalogueSkeleton } from './catalogue-skeleton';
import { CatalogueImage } from '../components/storefront/catalogue-image';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/s/laptop-world',
}));

it('keeps search focused without duplicating filter controls or categories inside Search Overlay', () => {
  const search = renderToStaticMarkup(
    <StorefrontHeaderSearch search="camera" setSearch={vi.fn()} submitSearch={vi.fn()} busy />,
  );
  expect(search).toContain('role="search"');
  expect(search).toContain('aria-haspopup="dialog"');
  expect(search).toContain('aria-label="Clear search"');
  expect(search).toContain('Searching catalogue');

  const client = new StorefrontClient(vi.fn() as unknown as RequestExecutor);
  const overlay = renderToStaticMarkup(
    <StorefrontProvider
      client={client}
      shopSlug="laptop-world"
      shop={{
        id: '00000000-0000-4000-8000-000000000030',
        slug: 'laptop-world',
        name: 'Laptop World',
        isDefault: false,
        tradingName: null,
        registeredAddress: null,
        contactEmail: null,
        contactPhone: null,
        websiteUrl: null,
        logoUrl: null,
      }}
    >
      <StorefrontSearchOverlay open initialQuery="smps" onClose={vi.fn()} onApplySearch={vi.fn()} />
    </StorefrontProvider>,
  );
  expect(overlay).toContain('aria-label="Back"');
  expect(overlay).toContain('aria-label="Clear search"');
  expect(overlay).toContain('sq-search-input');
  expect(overlay).toContain('h-[100dvh]');
  expect(overlay).not.toContain('Browse categories');
  expect(overlay).not.toContain('Filter products');
  expect(overlay).not.toContain('>Search<');
  expect(overlay).not.toContain('Search by product name');

  const placeholder = renderToStaticMarkup(<CatalogueSkeleton />);
  expect(placeholder).toContain('aria-label="Loading products"');
  expect(placeholder).not.toContain('<button');
});

it('supports arbitrary category depth, partially selected parents, and adaptive filter presentations', () => {
  const categories = [
    { name: 'CCTV', id: 'root-1', slug: 'cctv', parentId: null, createdAt: '', updatedAt: '' },
    {
      name: 'IP Cameras',
      id: 'mid-1',
      slug: 'ip-cameras',
      parentId: 'root-1',
      createdAt: '',
      updatedAt: '',
    },
    {
      name: 'Box Cameras',
      id: 'leaf-1',
      slug: 'box-cameras',
      parentId: 'mid-1',
      createdAt: '',
      updatedAt: '',
    },
    {
      name: 'Networking',
      id: 'root-2',
      slug: 'networking',
      parentId: null,
      createdAt: '',
      updatedAt: '',
    },
  ];
  const brands = [{ name: 'CP Plus', slug: 'cpplus', id: 'b' }];

  const inactiveBar = renderToStaticMarkup(
    <ActiveFiltersBar
      categories={categories}
      brands={brands}
      selectedCategory=""
      selectedBrand=""
      onClearCategory={vi.fn()}
      onClearBrand={vi.fn()}
      onClearAll={vi.fn()}
    />,
  );
  expect(inactiveBar).toBe('');

  const activeBar = renderToStaticMarkup(
    <ActiveFiltersBar
      categories={categories}
      brands={brands}
      facets={[
        {
          slug: 'resolution',
          name: 'Resolution',
          valueType: 'select',
          unitSymbol: null,
          sortOrder: 0,
          values: [{ value: '4mp', label: '4MP', count: 2 }],
        },
      ]}
      selectedCategory="box-cameras"
      selectedBrand="cpplus"
      selectedSpecs={{ resolution: ['4mp'] }}
      onClearCategory={vi.fn()}
      onClearBrand={vi.fn()}
      onClearSpec={vi.fn()}
      onClearAll={vi.fn()}
    />,
  );
  expect(activeBar).toContain('Box Cameras');
  expect(activeBar).toContain('CP Plus');
  expect(activeBar).toContain('Resolution: 4MP');
  expect(activeBar).toContain('Clear Filters');

  const inlineSearch = renderToStaticMarkup(
    <StorefrontProvider
      client={new StorefrontClient(vi.fn() as unknown as RequestExecutor)}
      shopSlug="laptop-world"
      shop={{
        id: '00000000-0000-4000-8000-000000000030',
        slug: 'laptop-world',
        name: 'Laptop World',
        isDefault: false,
        tradingName: null,
        registeredAddress: null,
        contactEmail: null,
        contactPhone: null,
        websiteUrl: null,
        logoUrl: null,
      }}
    >
      <CatalogueInlineSearch />
    </StorefrontProvider>,
  );
  expect(inlineSearch).toContain('role="combobox"');
  expect(inlineSearch).toContain('aria-expanded="false"');
  expect(inlineSearch).not.toContain('aria-label="Back"');

  const sortHtml = renderToStaticMarkup(<CatalogueSortControl value="newest" onChange={vi.fn()} />);
  expect(sortHtml).toContain('Newest First');
  expect(sortHtml).toContain('Name: A to Z');
  expect(sortHtml).toContain('Name: Z to A');
  expect(sortHtml).not.toContain('Price');
  expect(sortHtml).not.toContain('Popular');

  const trigger = renderToStaticMarkup(
    <CatalogueFilterTrigger activeCount={2} open={false} onOpen={vi.fn()} />,
  );
  expect(trigger).toContain('Filter products (2 active)');

  const sheet = renderToStaticMarkup(
    <StorefrontProvider
      client={new StorefrontClient(vi.fn() as unknown as RequestExecutor)}
      shopSlug="laptop-world"
      shop={{
        id: '00000000-0000-4000-8000-000000000030',
        slug: 'laptop-world',
        name: 'Laptop World',
        isDefault: false,
        tradingName: null,
        registeredAddress: null,
        contactEmail: null,
        contactPhone: null,
        websiteUrl: null,
        logoUrl: null,
      }}
    >
      <CatalogueFilterDialog
        open
        mode="mobile"
        categories={categories}
        brands={brands}
        selectedCategory="box-cameras"
        selectedBrand=""
        onApply={vi.fn()}
        onClose={vi.fn()}
      />
    </StorefrontProvider>,
  );
  expect(sheet).toContain('Filters');
  expect(sheet).toContain('All categories');
  expect(sheet).toContain('Box Cameras');
  expect(sheet).toContain('aria-checked="mixed"');
  expect(sheet).toContain('aria-checked="true"');
  expect(sheet).toContain('All brands');
  expect(sheet).toContain('Apply Filters');
  expect(sheet).toContain('Clear Filters');
});

it('optimizes only public upload paths and keeps remote and signed sources intact', () => {
  const render = (src: string) =>
    renderToStaticMarkup(
      <CatalogueImage src={src} sizes="64px" alt="Camera" className="object-contain" />,
    );
  const optimized = renderToStaticMarkup(
    <CatalogueImage
      src="/uploads/products/camera.webp"
      sizes="(min-width: 1280px) 266px, calc(100vw - 58px)"
      alt="Camera"
      className="object-contain"
      priority
    />,
  );
  expect(optimized).toContain('srcSet=');
  expect(optimized).toContain('fetchPriority="high"');
  expect(optimized).toContain('loading="eager"');
  for (const src of [
    'https://cdn.example.test/product.jpg',
    '/uploads/product.jpg?sig=test',
    '/api/v1/public/guest/quotations/photo.png',
  ]) {
    const result = render(src);
    expect(result).toContain('src="' + src + '"');
    expect(result).not.toContain('_next/image');
  }
});
