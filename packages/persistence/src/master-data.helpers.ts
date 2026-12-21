import { eq, or, type SQL } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';

export function scopedReadFilter(
  shopIdCol: PgColumn,
  scopeCol: PgColumn,
  shopId: string,
  scope: 'all' | 'global' | 'shop' = 'all',
): SQL {
  if (scope === 'global') return eq(scopeCol, 'global');
  if (scope === 'shop') return eq(shopIdCol, shopId);
  return or(eq(shopIdCol, shopId), eq(scopeCol, 'global'))!;
}

export function persistenceError(code: string, message: string): Error & { code: string } {
  const error = new Error(message) as Error & { code: string };
  error.code = code;
  return error;
}
