import { describe, expect, it } from 'vitest';
import {
  NewSixDigitPinSchema,
  OwnerRegisterRequestSchema,
  RequestPinResetOtpSchema,
  ResetPinWithOtpSchema,
  validateNewPin,
} from './index.js';

describe('6-Digit PIN & OTP contracts', () => {
  it('accepts strong 6-digit numeric PINs and rejects weak/non-numeric PINs', () => {
    expect(NewSixDigitPinSchema.parse('482915')).toBe('482915');
    expect(validateNewPin('123456')).toContain('predictable');
    expect(validateNewPin('654321')).toContain('predictable');
    expect(validateNewPin('111111')).toContain('predictable');
    expect(validateNewPin('121212')).toContain('predictable');
    expect(validateNewPin('12345')).toContain('6 digits');
    expect(validateNewPin('12ab56')).toContain('6 digits');
  });

  it('validates shop owner registration with a 6-digit PIN and OTP reset payloads', () => {
    const reg = OwnerRegisterRequestSchema.parse({
      name: 'Ravi Kumar',
      email: 'OWNER@SHOP.TEST',
      pin: '482915',
      shopName: 'Ravi Electronics',
      shopSlug: 'ravi-electronics',
      acceptTerms: true,
    });
    expect(reg.email).toBe('owner@shop.test');
    expect(reg.pin).toBe('482915');

    expect(RequestPinResetOtpSchema.parse({ email: 'Owner@Shop.test' })).toEqual({
      email: 'owner@shop.test',
    });

    expect(() =>
      ResetPinWithOtpSchema.parse({ email: 'owner@shop.test', otp: '12345', newPin: '482915' }),
    ).toThrow();
    expect(() =>
      ResetPinWithOtpSchema.parse({ email: 'owner@shop.test', otp: '654987', newPin: '123456' }),
    ).toThrow();
    expect(
      ResetPinWithOtpSchema.parse({ email: 'owner@shop.test', otp: '654987', newPin: '482915' }),
    ).toEqual({
      email: 'owner@shop.test',
      otp: '654987',
      newPin: '482915',
    });
  });
});
