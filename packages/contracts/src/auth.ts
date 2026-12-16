import { z } from 'zod';
import { PASSWORD_POLICY, StrongPasswordSchema } from './password-policy.js';
import { NewSixDigitPinSchema, PIN_POLICY, SixDigitPinSchema } from './pin-policy.js';

export {
  PASSWORD_POLICY,
  StrongPasswordSchema,
  isCommonPassword,
  validateNewPassword,
} from './password-policy.js';
export {
  PIN_POLICY,
  NewSixDigitPinSchema,
  OtpCodeSchema,
  SixDigitPinSchema,
  isWeakPin,
  validateNewPin,
} from './pin-policy.js';

/**
 * Canonical role-based permissions enforced across the API and admin UI.
 * Extensible AdminPermissionSchema remains intact for backward-compatible
 * token claims while routes and UI standardize on CANONICAL_PERMISSIONS.
 */
export const CANONICAL_PERMISSIONS = {
  SUPER_ADMIN_MANAGE: 'super_admin:manage',
  SHOP_MANAGE: 'shop:manage',
  ADMIN_MANAGE: 'admin:manage',
  CATALOGUE_READ: 'catalogue:read',
  CATALOGUE_MANAGE: 'catalogue:manage',
  PRICING_MANAGE: 'pricing:manage',
  QUOTATIONS_READ: 'quotations:read',
  QUOTATIONS_MANAGE: 'quotations:manage',
  SETTINGS_READ: 'settings:read',
  SETTINGS_MANAGE: 'settings:manage',
} as const;

export const CANONICAL_PERMISSION_LIST = [
  CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE,
  CANONICAL_PERMISSIONS.SHOP_MANAGE,
  CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  CANONICAL_PERMISSIONS.CATALOGUE_READ,
  CANONICAL_PERMISSIONS.CATALOGUE_MANAGE,
  CANONICAL_PERMISSIONS.PRICING_MANAGE,
  CANONICAL_PERMISSIONS.QUOTATIONS_READ,
  CANONICAL_PERMISSIONS.QUOTATIONS_MANAGE,
  CANONICAL_PERMISSIONS.SETTINGS_READ,
  CANONICAL_PERMISSIONS.SETTINGS_MANAGE,
] as const;

export const CanonicalPermissionSchema = z.enum(CANONICAL_PERMISSION_LIST);
export type CanonicalPermission = z.infer<typeof CanonicalPermissionSchema>;

export const PERMISSION_GROUPS = {
  CATALOGUE_READ: [
    CANONICAL_PERMISSIONS.CATALOGUE_READ,
    CANONICAL_PERMISSIONS.CATALOGUE_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  ],
  CATALOGUE_MANAGE: [CANONICAL_PERMISSIONS.CATALOGUE_MANAGE, CANONICAL_PERMISSIONS.ADMIN_MANAGE],
  PRICING_EXPORT: [
    CANONICAL_PERMISSIONS.PRICING_MANAGE,
    CANONICAL_PERMISSIONS.CATALOGUE_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  ],
  QUOTATIONS_READ: [
    CANONICAL_PERMISSIONS.QUOTATIONS_READ,
    CANONICAL_PERMISSIONS.QUOTATIONS_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  ],
  QUOTATIONS_MANAGE: [CANONICAL_PERMISSIONS.QUOTATIONS_MANAGE, CANONICAL_PERMISSIONS.ADMIN_MANAGE],
  SETTINGS_READ: [
    CANONICAL_PERMISSIONS.SETTINGS_READ,
    CANONICAL_PERMISSIONS.SETTINGS_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  ],
  SETTINGS_MANAGE: [CANONICAL_PERMISSIONS.SETTINGS_MANAGE, CANONICAL_PERMISSIONS.ADMIN_MANAGE],
  COMPANY_SETTINGS_READ: [
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
    CANONICAL_PERMISSIONS.SETTINGS_READ,
    CANONICAL_PERMISSIONS.SETTINGS_MANAGE,
    CANONICAL_PERMISSIONS.QUOTATIONS_MANAGE,
  ],
  LEGACY_INTEGRATION_READ: [
    CANONICAL_PERMISSIONS.SETTINGS_READ,
    CANONICAL_PERMISSIONS.SETTINGS_MANAGE,
    CANONICAL_PERMISSIONS.CATALOGUE_READ,
    CANONICAL_PERMISSIONS.CATALOGUE_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  ],
  LEGACY_INTEGRATION_MANAGE: [
    CANONICAL_PERMISSIONS.SETTINGS_MANAGE,
    CANONICAL_PERMISSIONS.CATALOGUE_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  ],
  SHOP_READ: [
    CANONICAL_PERMISSIONS.SHOP_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
    CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE,
    CANONICAL_PERMISSIONS.SETTINGS_READ,
    CANONICAL_PERMISSIONS.SETTINGS_MANAGE,
  ],
  SHOP_MANAGE: [
    CANONICAL_PERMISSIONS.SHOP_MANAGE,
    CANONICAL_PERMISSIONS.ADMIN_MANAGE,
    CANONICAL_PERMISSIONS.SUPER_ADMIN_MANAGE,
  ],
} as const;

export function hasAnyPermission(
  granted: readonly string[] | undefined,
  required: readonly string[],
): boolean {
  if (!granted || granted.length === 0) return false;
  return required.some((permission) => granted.includes(permission));
}

export const AdminPermissionSchema = z
  .string()
  .min(1)
  .max(100)
  .refine((val) => val.trim().length > 0 && val === val.trim(), {
    message: 'Permission identifier must not be blank or contain surrounding whitespace',
  });

export const AdminUserStatusSchema = z.enum(['active', 'suspended']);
export const AccountTypeSchema = z.enum(['shop_owner', 'platform_admin']);
export const AuthPortalSchema = z.enum(['owner', 'platform_admin']);

export const OWNER_DEFAULT_PERMISSIONS = [
  CANONICAL_PERMISSIONS.SHOP_MANAGE,
  CANONICAL_PERMISSIONS.ADMIN_MANAGE,
  CANONICAL_PERMISSIONS.CATALOGUE_READ,
  CANONICAL_PERMISSIONS.CATALOGUE_MANAGE,
  CANONICAL_PERMISSIONS.PRICING_MANAGE,
  CANONICAL_PERMISSIONS.QUOTATIONS_READ,
  CANONICAL_PERMISSIONS.QUOTATIONS_MANAGE,
  CANONICAL_PERMISSIONS.SETTINGS_READ,
  CANONICAL_PERMISSIONS.SETTINGS_MANAGE,
] as const;

export const AdminUserSchema = z
  .object({
    id: z.string().uuid(),
    email: z.string().trim().email().toLowerCase(),
    name: z.string().trim().min(1),
    status: AdminUserStatusSchema,
    accountType: AccountTypeSchema.optional(),
    emailVerifiedAt: z.string().datetime().nullable().optional(),
    permissions: z
      .array(AdminPermissionSchema)
      .refine((items) => new Set(items).size === items.length, {
        message: 'Permissions array must not contain duplicate entries',
      }),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict();

export const LoginRequestSchema = z
  .object({
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(PIN_POLICY.LENGTH).max(PASSWORD_POLICY.MAX_LENGTH).optional(),
    pin: SixDigitPinSchema.optional(),
    portal: AuthPortalSchema.optional(),
  })
  .strict()
  .refine((data) => Boolean(data.pin ?? data.password), {
    message: 'A 6-digit PIN or password is required',
    path: ['pin'],
  });

export const ChangePasswordRequestSchema = z
  .object({
    currentPassword: z.string().min(1).max(PASSWORD_POLICY.MAX_LENGTH),
    newPassword: z.union([NewSixDigitPinSchema, StrongPasswordSchema]),
  })
  .strict()
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'New credential must be different from your current credential',
    path: ['newPassword'],
  });

export const ChangePasswordResponseSchema = z
  .object({
    success: z.literal(true),
    expiresAt: z.string().datetime(),
  })
  .strict();

export const SessionResponseSchema = z
  .object({
    user: AdminUserSchema,
    expiresAt: z.string().datetime(),
  })
  .strict();

export const LogoutResponseSchema = z
  .object({
    success: z.literal(true),
  })
  .strict();

export type AdminPermission = z.infer<typeof AdminPermissionSchema>;
export type AdminUserStatus = z.infer<typeof AdminUserStatusSchema>;
export type AccountType = z.infer<typeof AccountTypeSchema>;
export type AuthPortal = z.infer<typeof AuthPortalSchema>;
export type AdminUser = z.infer<typeof AdminUserSchema>;
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;
export type ChangePasswordResponse = z.infer<typeof ChangePasswordResponseSchema>;
export type SessionResponse = z.infer<typeof SessionResponseSchema>;
export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;
