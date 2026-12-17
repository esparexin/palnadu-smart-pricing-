import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CANONICAL_PERMISSIONS } from '@palnadu/contracts';
import { MobileNavDrawer } from '@palnadu/ui/mobile-nav-drawer';
import { SmartQuoteFooter } from '@palnadu/ui/smartquote-shell';
import { CATALOGUE_TAB_ITEMS, isCataloguePath } from './components/admin-nav-items.js';
import { CatalogueTabs } from './components/admin/catalogue-tabs.js';

let mockPathname = '/admin/products';
let mockPermissions: string[] = [CANONICAL_PERMISSIONS.CATALOGUE_READ];

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

vi.mock('./context/auth-context', () => ({
  useAuth: () => ({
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
});
