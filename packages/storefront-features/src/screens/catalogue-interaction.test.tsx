import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { CatalogueSearch } from './catalogue-search';
import { CatalogueSkeleton } from './catalogue-skeleton';
import { ProductFilters } from '../components/storefront/product-filters';
import { CatalogueImage } from '../components/storefront/catalogue-image';

it('keeps search accessible and announces pending results without presenting stale product actions', () => {
  const search = renderToStaticMarkup(
    <CatalogueSearch search="camera" setSearch={vi.fn()} submitSearch={vi.fn()} busy />,
  );
  expect(search).toContain('role="search"');
  expect(search).toContain('aria-label="Clear search"');
  expect(search).toContain('Searching catalogue');
  const placeholder = renderToStaticMarkup(<CatalogueSkeleton />);
  expect(placeholder).toContain('aria-label="Loading products"');
  expect(placeholder).not.toContain('<button');
});

it('preserves the automatic single category and provides named controls for multiple categories', () => {
  const category = {
    name: 'Cameras',
    id: 'a',
    slug: 'cameras',
    parentId: null,
    createdAt: '',
    updatedAt: '',
  };
  const props = {
    selectedCategory: 'cameras',
    selectedBrand: '',
    categories: [category],
    brands: [{ name: 'Example', slug: 'example', id: 'b' }],
    onCategoryChange: vi.fn(),
    onBrandChange: vi.fn(),
    onReset: vi.fn(),
  };
  const single = renderToStaticMarkup(<ProductFilters {...props} />);
  expect(single).not.toContain('aria-label="Category"');
  expect(single).not.toContain('Reset');
  const multi = renderToStaticMarkup(
    <ProductFilters
      {...props}
      categories={[category, { ...category, id: 'c', slug: 'lenses', name: 'Lenses' }]}
    />,
  );
  expect(multi).toContain('aria-label="Category"');
  expect(multi).toContain('aria-label="Brand"');
  expect(multi).toContain('value="cameras" selected=""');
  expect(multi).toContain('Reset');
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
