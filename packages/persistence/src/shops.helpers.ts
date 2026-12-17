import {
  nullToUndefined,
  omitUndefined,
  type AdminShopUpdate,
  type ShopMembershipRole,
  type ShopMembershipStatus,
  type ShopMembershipSummary,
  type ShopStatus,
  type ShopWithMembership,
} from '@palnadu/contracts';
import { shops } from './shops.schema.js';

export type ShopErrorCode =
  | 'RESERVED_SHOP_SLUG'
  | 'INVALID_TERMS_VERSION'
  | 'SHOP_SLUG_CONFLICT'
  | 'IDEMPOTENCY_CONFLICT'
  | 'FORBIDDEN'
  | 'NOT_FOUND';

export class ShopServiceError extends Error {
  public readonly code: ShopErrorCode;
  public readonly statusCode: 400 | 403 | 404 | 409;

  constructor(code: ShopErrorCode, statusCode: 400 | 403 | 404 | 409, message: string) {
    super(message);
    this.name = 'ShopServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function toShopDto(
  row: typeof shops.$inferSelect,
  membership: { role: string; status: string } | null,
): ShopWithMembership {
  const mappedMembership: ShopMembershipSummary | null = membership
    ? {
        role: membership.role as ShopMembershipRole,
        status: membership.status as ShopMembershipStatus,
      }
    : null;

  return omitUndefined({
    id: row.id,
    name: row.name,
    slug: row.slug,
    status: row.status as ShopStatus,
    isDefault: row.isDefault,
    tradingName: row.tradingName,
    registeredAddress: row.registeredAddress,
    contactEmail: row.contactEmail,
    contactPhone: row.contactPhone,
    websiteUrl: row.websiteUrl,
    gstin: row.gstin,
    logoUrl: row.logoUrl,
    quotationTerms: row.quotationTerms,
    bankDetails: row.bankDetails,
    autoIssueQuotations: nullToUndefined(row.autoIssueQuotations),
    responseTimeframe: row.responseTimeframe,
    termsVersion: row.termsVersion,
    privacyVersion: row.privacyVersion,
    termsAcceptedAt: row.termsAcceptedAt ? row.termsAcceptedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    membership: mappedMembership,
  }) as ShopWithMembership;
}

function normalizeOptional(value: string | null | undefined): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

const OPTIONAL_PROFILE_KEYS = [
  'tradingName',
  'registeredAddress',
  'contactEmail',
  'contactPhone',
  'websiteUrl',
  'gstin',
  'logoUrl',
  'quotationTerms',
  'bankDetails',
  'responseTimeframe',
] as const;

export function buildShopProfilePatch(input: AdminShopUpdate): Partial<typeof shops.$inferInsert> {
  const patch: Partial<typeof shops.$inferInsert> = { updatedAt: new Date() };
  if (input.name !== undefined) {
    patch.name = input.name.trim();
  }
  if (input.autoIssueQuotations !== undefined) {
    patch.autoIssueQuotations = input.autoIssueQuotations;
  }
  for (const key of OPTIONAL_PROFILE_KEYS) {
    if (input[key] !== undefined) {
      patch[key] = normalizeOptional(input[key]);
    }
  }
  return patch;
}

export function handleShopUniqueViolation(err: unknown): never {
  if (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === '23505'
  ) {
    const constraint =
      'constraint' in err ? String((err as { constraint?: string }).constraint) : '';
    if (constraint.includes('idempotency')) {
      throw new ShopServiceError('IDEMPOTENCY_CONFLICT', 409, 'Duplicate shop submission conflict');
    }
    throw new ShopServiceError(
      'SHOP_SLUG_CONFLICT',
      409,
      'A shop with this URL slug already exists',
    );
  }
  throw err;
}
