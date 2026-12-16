import { z } from 'zod';
import { AdminUserSchema } from './auth.js';
import { StrongPasswordSchema } from './password-policy.js';
import { NewSixDigitPinSchema, OtpCodeSchema } from './pin-policy.js';
import { LEGAL_DOCUMENT_VERSIONS, ShopSlugSchema, ShopWithMembershipSchema } from './shops.js';

export const OwnerRegisterRequestSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().toLowerCase(),
    pin: NewSixDigitPinSchema.optional(),
    password: StrongPasswordSchema.optional(),
    shopName: z.string().trim().min(2).max(150),
    shopSlug: ShopSlugSchema,
    contactPhone: z.string().trim().max(30).nullable().optional(),
    registeredAddress: z.string().trim().max(500).nullable().optional(),
    acceptTerms: z.boolean().refine((v) => v === true, {
      message: 'Acceptance of Terms and Privacy Policy is required',
    }),
    termsVersion: z.string().trim().min(1).max(40).default(LEGAL_DOCUMENT_VERSIONS.TERMS),
    privacyVersion: z.string().trim().min(1).max(40).default(LEGAL_DOCUMENT_VERSIONS.PRIVACY),
  })
  .strict()
  .refine((data) => Boolean(data.pin ?? data.password), {
    message: 'A 6-digit security PIN is required',
    path: ['pin'],
  });

export const OwnerRegisterResponseSchema = z
  .object({
    user: AdminUserSchema,
    shop: ShopWithMembershipSchema,
    expiresAt: z.string().datetime(),
    verificationRequired: z.boolean(),
  })
  .strict();

export const ForgotPasswordRequestSchema = z
  .object({
    email: z.string().trim().email().toLowerCase(),
  })
  .strict();

export const ResetPasswordRequestSchema = z
  .object({
    token: z.string().trim().min(16).max(256),
    newPassword: StrongPasswordSchema,
  })
  .strict();

export const RequestPinResetOtpSchema = z
  .object({
    email: z.string().trim().email().toLowerCase(),
  })
  .strict();

export const ResetPinWithOtpSchema = z
  .object({
    email: z.string().trim().email().toLowerCase(),
    otp: OtpCodeSchema,
    newPin: NewSixDigitPinSchema,
  })
  .strict();

export const VerifyEmailRequestSchema = z
  .object({
    token: z.string().trim().min(16).max(256),
  })
  .strict();

export const UpdateProfileRequestSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
  })
  .strict();

export const AuthActionMessageResponseSchema = z
  .object({
    success: z.literal(true),
    message: z.string().min(1),
  })
  .strict();

export const VerifyEmailResponseSchema = z
  .object({
    success: z.literal(true),
    emailVerifiedAt: z.string().datetime(),
  })
  .strict();

export type OwnerRegisterRequest = z.infer<typeof OwnerRegisterRequestSchema>;
export type OwnerRegisterResponse = z.infer<typeof OwnerRegisterResponseSchema>;
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequestSchema>;
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequestSchema>;
export type RequestPinResetOtp = z.infer<typeof RequestPinResetOtpSchema>;
export type ResetPinWithOtp = z.infer<typeof ResetPinWithOtpSchema>;
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequestSchema>;
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;
export type AuthActionMessageResponse = z.infer<typeof AuthActionMessageResponseSchema>;
export type VerifyEmailResponse = z.infer<typeof VerifyEmailResponseSchema>;
