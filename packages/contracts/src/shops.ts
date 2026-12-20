import { z } from 'zod';
import { SlugSchema } from './catalogue.js';

export const SHOP_ID_HEADER = 'x-shop-id';
export const SHOP_SLUG_HEADER = 'x-shop-slug';

export const RESERVED_SHOP_SLUGS = [
  'admin',
  'api',
  'auth',
  'login',
  'logout',
  'register',
  'signup',
  'onboarding',
  'shop',
  'shops',
  's',
  'default',
  'public',
  'static',
  'assets',
  'health',
  'ready',
  'openapi',
  'quotations',
  'basket',
  'categories',
  'brands',
  'products',
  'settings',
  'system',
  'support',
  'terms',
  'privacy',
  'www',
  'app',
  'root',
  'graphql',
  'webhooks',
  'whatsapp',
  'media',
  'imports',
  'exports',
  'integrations',
  'inventory',
] as const;

const RESERVED_SLUG_SET = new Set<string>(RESERVED_SHOP_SLUGS);

export function isReservedShopSlug(slug: string): boolean {
  return RESERVED_SLUG_SET.has(slug.trim().toLowerCase());
}

export const LEGAL_DOCUMENT_VERSIONS = {
  TERMS: '2026-12-16',
  PRIVACY: '2026-12-16',
} as const;

export const ShopSlugSchema = SlugSchema.refine((val) => !isReservedShopSlug(val), {
  message: 'This shop URL slug is reserved and cannot be used',
});

export const PublicShopQuerySchema = z.object({ shopSlug: SlugSchema.optional() }).strict();
export type PublicShopQuery = z.infer<typeof PublicShopQuerySchema>;

export const ShopStatusSchema = z.enum(['active', 'suspended']);
export const ShopMembershipRoleSchema = z.enum(['owner', 'operator', 'viewer']);
export const ShopMembershipStatusSchema = z.enum(['active', 'suspended']);

const SafeWebsiteUrlSchema = z
  .string()
  .trim()
  .max(255)
  .refine(
    (v) => {
      try {
        const parsed = new URL(v);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Website URL must use http or https' },
  );

const SafeLogoUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => {
      if (v.startsWith('/') && !v.startsWith('//')) return true;
      try {
        const parsed = new URL(v);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Logo URL must be a relative path or an http/https URL' },
  );

export const ShopResponseSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    slug: z.string(),
    status: ShopStatusSchema,
    isDefault: z.boolean(),
    tradingName: z.string().nullable(),
    registeredAddress: z.string().nullable(),
    contactEmail: z.string().nullable(),
    contactPhone: z.string().nullable(),
    websiteUrl: z.string().nullable(),
    gstin: z.string().nullable(),
    logoUrl: z.string().nullable(),
    quotationTerms: z.string().nullable(),
    bankDetails: z.string().nullable(),
    autoIssueQuotations: z.boolean().optional(),
    responseTimeframe: z.string().nullable().optional(),
    termsVersion: z.string().nullable(),
    privacyVersion: z.string().nullable(),
    termsAcceptedAt: z.string().datetime().nullable(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const ShopMembershipSummarySchema = z
  .object({
    role: ShopMembershipRoleSchema,
    status: ShopMembershipStatusSchema,
  })
  .strict();

export const ShopWithMembershipSchema = ShopResponseSchema.extend({
  membership: ShopMembershipSummarySchema.nullable(),
}).strict();

export const ShopListResponseSchema = z
  .object({
    items: z.array(ShopWithMembershipSchema),
  })
  .strict();

export const PublicShopProfileSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    slug: z.string(),
    isDefault: z.boolean(),
    tradingName: z.string().nullable(),
    registeredAddress: z.string().nullable(),
    contactEmail: z.string().nullable(),
    contactPhone: z.string().nullable(),
    websiteUrl: z.string().nullable(),
    logoUrl: z.string().nullable(),
    autoIssueQuotations: z.boolean().optional(),
    responseTimeframe: z.string().nullable().optional(),
  })
  .strict();

export const PublicShopSummarySchema = z
  .object({
    slug: z.string(),
    name: z.string(),
    isDefault: z.boolean(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const PublicShopListResponseSchema = z
  .object({
    items: z.array(PublicShopSummarySchema),
  })
  .strict();

export function buildShopStorefrontPath(shopSlug?: string | null, isDefault = false): string {
  const normalized = shopSlug?.trim().toLowerCase();
  if (!normalized || isDefault) return '/';
  return `/s/${normalized}`;
}

export function buildShopProductPath(
  shopSlug: string | null | undefined,
  productSlug: string,
  isDefault = false,
): string {
  const base = buildShopStorefrontPath(shopSlug, isDefault);
  return base === '/' ? `/products/${productSlug}` : `${base}/products/${productSlug}`;
}

export const AdminShopCreateSchema = z
  .object({
    name: z.string().trim().min(2).max(150),
    slug: ShopSlugSchema,
    tradingName: z.string().trim().max(150).nullable().optional(),
    registeredAddress: z.string().trim().max(500).nullable().optional(),
    contactEmail: z.string().trim().email().toLowerCase().nullable().optional(),
    contactPhone: z.string().trim().max(30).nullable().optional(),
    websiteUrl: SafeWebsiteUrlSchema.nullable().optional(),
    gstin: z.string().trim().max(30).nullable().optional(),
    logoUrl: SafeLogoUrlSchema.nullable().optional(),
    quotationTerms: z.string().trim().max(2000).nullable().optional(),
    bankDetails: z.string().trim().max(1000).nullable().optional(),
    autoIssueQuotations: z.boolean().optional(),
    responseTimeframe: z.string().trim().max(120).nullable().optional(),
    acceptTerms: z.boolean().refine((v) => v === true, {
      message: 'Acceptance of Terms and Privacy Policy is required',
    }),
    termsVersion: z.string().trim().min(1).max(40).default(LEGAL_DOCUMENT_VERSIONS.TERMS),
    privacyVersion: z.string().trim().min(1).max(40).default(LEGAL_DOCUMENT_VERSIONS.PRIVACY),
    idempotencyKey: z.string().trim().min(8).max(128).optional(),
  })
  .strict();

export const AdminShopUpdateSchema = z
  .object({
    name: z.string().trim().min(2).max(150).optional(),
    tradingName: z.string().trim().max(150).nullable().optional(),
    registeredAddress: z.string().trim().max(500).nullable().optional(),
    contactEmail: z.string().trim().email().toLowerCase().nullable().optional(),
    contactPhone: z.string().trim().max(30).nullable().optional(),
    websiteUrl: SafeWebsiteUrlSchema.nullable().optional(),
    gstin: z.string().trim().max(30).nullable().optional(),
    logoUrl: SafeLogoUrlSchema.nullable().optional(),
    quotationTerms: z.string().trim().max(2000).nullable().optional(),
    bankDetails: z.string().trim().max(1000).nullable().optional(),
    autoIssueQuotations: z.boolean().optional(),
    responseTimeframe: z.string().trim().max(120).nullable().optional(),
  })
  .strict();

export type ShopStatus = z.infer<typeof ShopStatusSchema>;
export type ShopMembershipRole = z.infer<typeof ShopMembershipRoleSchema>;
export type ShopMembershipStatus = z.infer<typeof ShopMembershipStatusSchema>;
export type ShopResponse = z.infer<typeof ShopResponseSchema>;
export type ShopMembershipSummary = z.infer<typeof ShopMembershipSummarySchema>;
export type ShopWithMembership = z.infer<typeof ShopWithMembershipSchema>;
export type ShopListResponse = z.infer<typeof ShopListResponseSchema>;
export type PublicShopProfile = z.infer<typeof PublicShopProfileSchema>;
export type PublicShopSummary = z.infer<typeof PublicShopSummarySchema>;
export type PublicShopListResponse = z.infer<typeof PublicShopListResponseSchema>;
export type AdminShopCreate = z.infer<typeof AdminShopCreateSchema>;
export type AdminShopUpdate = z.infer<typeof AdminShopUpdateSchema>;
