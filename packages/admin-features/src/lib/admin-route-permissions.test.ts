import { describe, expect, it } from 'vitest';
import { CANONICAL_PERMISSIONS } from '@palnadu/contracts';
import { canAccessAdminPath } from './admin-route-permissions.js';

describe('admin route permission guard', () => {
  it('allows overview and account routes for any authenticated user', () => {
    const none = () => false;
    expect(canAccessAdminPath('/admin', none)).toBe(true);
    expect(canAccessAdminPath('/admin/account', none)).toBe(true);
    expect(canAccessAdminPath('/admin/onboarding', none)).toBe(true);
  });

  it('enforces module permissions on restricted admin paths', () => {
    const catalogueReader = (required: readonly string[]) =>
      required.includes(CANONICAL_PERMISSIONS.CATALOGUE_READ);

    expect(canAccessAdminPath('/admin/products', catalogueReader)).toBe(true);
    expect(canAccessAdminPath('/admin/brands', catalogueReader)).toBe(true);
    expect(canAccessAdminPath('/admin/imports', catalogueReader)).toBe(false);
    expect(canAccessAdminPath('/admin/shops', catalogueReader)).toBe(false);
    expect(canAccessAdminPath('/admin/settings', catalogueReader)).toBe(false);
  });
});
