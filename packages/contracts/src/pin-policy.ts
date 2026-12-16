import { z } from 'zod';

export const PIN_POLICY = {
  LENGTH: 6,
  MAX_FAILED_ATTEMPTS: 3,
  LOCKOUT_SECONDS: 900,
  OTP_LENGTH: 6,
  OTP_TTL_MINUTES: 15,
  MAX_OTP_ATTEMPTS: 5,
} as const;

const ASCENDING_DIGITS = '01234567890123456789';
const DESCENDING_DIGITS = '98765432109876543210';

const COMMON_WEAK_PINS = new Set([
  '121212',
  '112233',
  '123123',
  '102030',
  '696969',
  '101010',
  '202020',
]);

/**
 * Checks whether a 6-digit numeric PIN is sequential, repeated, or trivially guessable.
 */
export function isWeakPin(pin: string): boolean {
  if (!/^\d{6}$/.test(pin)) return true;
  if (new Set(pin).size <= 2) return true;
  if (ASCENDING_DIGITS.includes(pin) || DESCENDING_DIGITS.includes(pin)) return true;
  return COMMON_WEAK_PINS.has(pin);
}

/**
 * Validates a newly chosen or reset 6-digit numeric PIN.
 * Returns null if valid or a safe human-readable error message.
 */
export function validateNewPin(pin: string): string | null {
  if (typeof pin !== 'string' || !/^\d{6}$/.test(pin)) {
    return `Security PIN must be exactly ${PIN_POLICY.LENGTH} digits (0-9)`;
  }
  if (isWeakPin(pin)) {
    return 'Security PIN is too predictable (avoid repeated or sequential digits such as 123456)';
  }
  return null;
}

export const SixDigitPinSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, `PIN must be exactly ${PIN_POLICY.LENGTH} numeric digits`);

export const NewSixDigitPinSchema = SixDigitPinSchema.superRefine((pin, ctx) => {
  const issue = validateNewPin(pin);
  if (issue) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: issue });
  }
});

export const OtpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, `OTP code must be a ${PIN_POLICY.OTP_LENGTH}-digit number`);
