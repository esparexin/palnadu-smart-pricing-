import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CANONICAL_PERMISSIONS } from '@palnadu/contracts';
import { MobileNavDrawer } from '@palnadu/ui/mobile-nav-drawer';
import { SmartQuoteFooter } from '@palnadu/ui/smartquote-shell';
import { CATALOGUE_TAB_ITEMS, isCataloguePath } from './components/admin-nav-items.js';
import { CatalogueTabs } from './components/admin/catalogue-tabs.js';
import { StorefrontReadinessCard } from './components/admin/dashboard-shop-cards.js';
import AdminDashboardPage from './screens/dashboard.js';
import { NotificationProvider } from '@palnadu/ui/notification-context';

let mockPathname = '/admin/products';
let mockPermissions: string[] = [CANONICAL_PERMISSIONS.CATALOGUE_READ];
const mockActiveShop = {
  id: 'shop-1',
  name: 'ServiceDunia',
  tradingName: 'ServiceDunia',
  slug: 'servicedunia',
  isDefault: false,
  status: 'active' as const,
  logoUrl: null as string | null,
  registeredAddress: null as string | null,
  contactPhone: null as string | null,
  quotationTerms: null as string | null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  membership: { role: 'owner' as const, status: 'active' as const },
};

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

vi.mock('./context/auth-context', () => ({
  useAuth: () => ({
    user: {
      id: 'u1',
      name: 'Kalyan',
      email: 'k@example.com',
      status: 'active',
      accountType: 'shop_owner',
    },
    activeShop: mockActiveShop,
    hasAnyPermission: (perms: readonly string[]) => perms.some((p) => mockPermissions.includes(p)),
  }),
}));

describe('Admin navigation SSOT and MobileNavDrawer', () => {
  it('detects all catalogue subroutes via isCataloguePath', () => {
    for (const tab of CATALOGUE_TAB_ITEMS) {
      expect(isCataloguePath(tab.href)).toBe(true);
    }
    expect(isCataloguePath('/admin/quotations')).toBe(false);
  });

  it('filters Import / Export tab when user only has catalogue:read', () => {
    mockPathname = '/admin/products';
    mockPermissions = [CANONICAL_PERMISSIONS.CATALOGUE_READ];
    const readOnlyHtml = renderToStaticMarkup(<CatalogueTabs />);
    expect(readOnlyHtml).toContain('Products');
    expect(readOnlyHtml).toContain('Brands');
    expect(readOnlyHtml).not.toContain('Import / Export');

    mockPermissions = [CANONICAL_PERMISSIONS.CATALOGUE_MANAGE];
    const manageHtml = renderToStaticMarkup(<CatalogueTabs />);
    expect(manageHtml).toContain('Import / Export');
  });

  it('renders MobileNavDrawer with left side attribute and SmartQuoteFooter with 44px links', () => {
    const drawerHtml = renderToStaticMarkup(
      <MobileNavDrawer id="mobile-sidebar" side="left" open={false} onClose={() => undefined}>
        <span>Nav</span>
      </MobileNavDrawer>,
    );
    expect(drawerHtml).toContain('id="mobile-sidebar"');
    expect(drawerHtml).toContain('data-side="left"');
    expect(drawerHtml).toContain('justify-start');

    const footerHtml = renderToStaticMarkup(<SmartQuoteFooter />);
    expect(footerHtml).toContain('min-h-[44px]');
  });

  it('auto-hides StorefrontReadinessCard when setup is complete and shows missing items otherwise', () => {
    const incompleteHtml = renderToStaticMarkup(
      <StorefrontReadinessCard activeShop={mockActiveShop} />,
    );
    expect(incompleteHtml).toContain('Setup incomplete:');
    expect(incompleteHtml).toContain('Shop logo, Address &amp; phone, Quotation terms');

    const completeHtml = renderToStaticMarkup(
      <StorefrontReadinessCard
        activeShop={{
          ...mockActiveShop,
          logoUrl: 'https://example.com/logo.png',
          registeredAddress: '123 Main St',
          contactPhone: '9999999999',
          quotationTerms: 'Valid 15 days',
        }}
      />,
    );
    expect(completeHtml).toBe('');
  });

  it('renders simplified Dashboard with SSOT quick links and no duplicate identity or legacy copy', () => {
    mockPermissions = [CANONICAL_PERMISSIONS.CATALOGUE_READ, CANONICAL_PERMISSIONS.QUOTATIONS_READ];
    const html = renderToStaticMarkup(
      <NotificationProvider>
        <AdminDashboardPage />
      </NotificationProvider>,
    );
    expect(html).toContain('Overview');
    expect(html).toContain('Quotations');
    expect(html).toContain('Products');
    expect(html).toContain('Categories');
    expect(html).toContain('Brands');
    expect(html).not.toContain('+ New Product');
    expect(html).not.toContain('Signed in as:');
    expect(html).not.toContain('Open Customer');
    expect(html).not.toContain('brand codes');
    expect(html).not.toContain('database-level');

    mockPermissions = [CANONICAL_PERMISSIONS.CATALOGUE_MANAGE];
    const managerHtml = renderToStaticMarkup(
      <NotificationProvider>
        <AdminDashboardPage />
      </NotificationProvider>,
    );
    expect(managerHtml).toContain('+ New Product');
    expect(managerHtml).not.toContain('Quotation Summary');
  });
});
