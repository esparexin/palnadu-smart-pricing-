import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CANONICAL_PERMISSIONS } from '@palnadu/contracts';
import { BrandModal } from '@palnadu/ui/brand-modal';
import { CategoryModal } from '@palnadu/ui/category-modal';
import {
  FLOATING_NOTIFICATION_CONTAINER_CLASS,
  NotificationBanner,
} from '@palnadu/ui/notification-banner';
import { NotificationProvider } from '@palnadu/ui/notification-context';
import { MobileActionBar, MOBILE_ACTION_BAR_SURFACE_CLASS } from '@palnadu/ui/mobile-action-bar';
import { PricingFields } from '@palnadu/ui/pricing-fields';
import { ImportPreviewSection } from './components/imports/import-preview-section.js';
import { ProductCoreFields } from './components/catalogue/product-core-fields.js';
import ProductsPage from './screens/products.js';

let mockPermissions: string[] = [CANONICAL_PERMISSIONS.CATALOGUE_READ];

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/admin/products',
}));

vi.mock('./context/auth-context', () => ({
  useAuth: () => ({
    hasAnyPermission: (perms: readonly string[]) => perms.some((p) => mockPermissions.includes(p)),
  }),
}));

describe('Admin mobile CTA centralization and visibility', () => {
  it('hides create CTA on ProductsPage while loading or when lacking catalogue:manage', () => {
    mockPermissions = [CANONICAL_PERMISSIONS.CATALOGUE_READ];
    const readOnlyHtml = renderToStaticMarkup(
      <NotificationProvider>
        <ProductsPage />
      </NotificationProvider>,
    );
    expect(readOnlyHtml).not.toContain('+ Create Product');

    mockPermissions = [CANONICAL_PERMISSIONS.CATALOGUE_MANAGE];
    const loadingHtml = renderToStaticMarkup(
      <NotificationProvider>
        <ProductsPage />
      </NotificationProvider>,
    );
    // Desktop button is shown for managers, while mobile fixed bar waits until loaded with items
    expect(loadingHtml).toContain('+ Create Product');
    expect(loadingHtml).not.toContain('aria-label="Product actions"');
  });

  it('renders ImportPreviewSection mobile action bar using shared safe-area surface', () => {
    const html = renderToStaticMarkup(
      <ImportPreviewSection
        preview={{
          batchId: 'b1',
          mode: 'create_only',
          totalRows: 2,
          validRows: 1,
          invalidRows: 1,
          errors: [{ rowNumber: 2, field: 'name', reason: 'Required' }],
          previewRows: [
            { rowNumber: 1, status: 'valid', changes: ['create'], data: { name: 'A', sku: 'S1' } },
            { rowNumber: 2, status: 'invalid', changes: [], data: { name: '', sku: 'S2' } },
          ],
        }}
        committing={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        onDownloadErrors={vi.fn()}
      />,
    );
    expect(html).toContain('aria-label="Import confirmation actions"');
    expect(html).toContain('Errors CSV');
    expect(html).toContain('env(safe-area-inset-bottom');
  });

  it('renders MobileActionBar with safe-area insets when visible and omits markup when hidden', () => {
    const visibleHtml = renderToStaticMarkup(
      <MobileActionBar ariaLabel="Primary mobile actions">
        <button type="button">Save</button>
      </MobileActionBar>,
    );
    expect(visibleHtml).toContain('fixed inset-x-0 bottom-0');
    expect(visibleHtml).toContain('env(safe-area-inset-bottom');
    expect(visibleHtml).toContain('env(safe-area-inset-left');
    expect(visibleHtml).toContain('env(safe-area-inset-right');
    expect(visibleHtml).toContain('aria-label="Primary mobile actions"');

    const hiddenHtml = renderToStaticMarkup(
      <MobileActionBar visible={false}>
        <button type="button">Hidden</button>
      </MobileActionBar>,
    );
    expect(hiddenHtml).toBe('');
    expect(MOBILE_ACTION_BAR_SURFACE_CLASS).toContain('backdrop-blur');
  });

  it('renders BrandModal and CategoryModal submit buttons in WorkflowDialog footer slot', () => {
    const brandHtml = renderToStaticMarkup(
      <BrandModal isOpen onClose={vi.fn()} onSuccess={vi.fn()} save={vi.fn()} />,
    );
    expect(brandHtml).toContain('<footer');
    expect(brandHtml).toContain('Create Brand');

    const categoryHtml = renderToStaticMarkup(
      <CategoryModal isOpen categories={[]} onClose={vi.fn()} onSuccess={vi.fn()} save={vi.fn()} />,
    );
    expect(categoryHtml).toContain('<footer');
    expect(categoryHtml).toContain('Create Category');
  });

  it('positions floating NotificationBanner top-anchored clear of mobile form inputs and bottom CTA bars', () => {
    expect(FLOATING_NOTIFICATION_CONTAINER_CLASS).toContain(
      'top-[calc(3.75rem+env(safe-area-inset-top,0px))]',
    );
    expect(FLOATING_NOTIFICATION_CONTAINER_CLASS).not.toContain('bottom-[calc(');
    const emptyHtml = renderToStaticMarkup(
      <NotificationProvider>
        <NotificationBanner variant="floating" />
      </NotificationProvider>,
    );
    expect(emptyHtml).toBe('');
  });

  it('renders ProductCoreFields with progressive disclosure and zero nested dialogs', () => {
    const html = renderToStaticMarkup(
      <ProductCoreFields
        name="4MP Dome Camera"
        onNameChange={vi.fn()}
        slug="4mp-dome-camera"
        onSlugChange={vi.fn()}
        brandId=""
        onBrandChange={vi.fn()}
        brands={[]}
        onBrandCreated={vi.fn()}
        categories={[]}
        selectedCategoryIds={[]}
        onCategoryToggle={vi.fn()}
        onCategoryCreated={vi.fn()}
        unit="piece"
        unitId=""
        onUnitChange={vi.fn()}
        model=""
        modelId=""
        onModelChange={vi.fn()}
        compatibleModelIds={[]}
        onCompatibleToggle={vi.fn()}
        units={[]}
        models={[]}
        onMasterReload={vi.fn().mockResolvedValue(undefined)}
        specifications={{}}
        onSpecificationsChange={vi.fn()}
        onFieldsLoaded={vi.fn()}
        description=""
        onDescriptionChange={vi.fn()}
        pricing={{
          mrpRupees: '',
          offerPriceRupees: '',
          discountType: 'none',
          discountValueInput: '0',
        }}
        onPricingChange={vi.fn()}
        status="draft"
        onStatusChange={vi.fn()}
      />,
    );
    expect(html).toContain('MRP (₹)');
    expect(html).toContain('Offer Price (₹)');
    expect(html).toContain('+ Add discount');
    expect(html).not.toContain('Pricing &amp; Discounts (optional)');
    expect(html).not.toContain('Unit &amp; Description (optional)');
    expect(html).not.toContain('Edit URL');
    expect(html).not.toContain('+ Add Brand');
    expect(html).not.toContain('+ Add Category');
    expect(html).not.toContain('+ Add Field');
    expect(html).not.toContain('Fields: Auto');
    expect(html).not.toContain('<dialog');
  });

  it('keeps offer price optional and omits developer jargon in PricingFields markup', () => {
    const html = renderToStaticMarkup(
      <PricingFields
        value={{
          mrpRupees: '',
          offerPriceRupees: '',
          discountType: 'none',
          discountValueInput: '0',
        }}
        onChange={vi.fn()}
      />,
    );
    expect(html).not.toContain('Integer-Paise');
    expect(html).not.toContain('required=""');
    expect(html).toContain('Optional (quote-based)');
  });
});
