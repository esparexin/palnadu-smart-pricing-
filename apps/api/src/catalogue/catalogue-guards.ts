import { PERMISSION_GROUPS } from '@palnadu/contracts';
import type { DatabaseClient } from '@palnadu/persistence';
import { requireAdminAuth, requireAdminPermission } from '../auth/auth.guards.js';
import { requireShopContext } from '../auth/shop-context.guards.js';

export function buildCatalogueGuards(database: DatabaseClient) {
  return {
    adminManage: [
      requireAdminAuth(database),
      requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_MANAGE),
      requireShopContext(database),
    ],
    adminRead: [
      requireAdminAuth(database),
      requireAdminPermission(...PERMISSION_GROUPS.CATALOGUE_READ),
      requireShopContext(database),
    ],
  };
}
