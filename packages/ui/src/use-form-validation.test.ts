import { describe, expect, it } from 'vitest';
import {
  extractServerFieldErrors,
  validateAllFields,
  validateSingleField,
} from './form-validation-helpers.js';

describe('useFormValidation helpers', () => {
  const validators = {
    email: (v: { email: string; pin: string }) =>
      v.email.includes('@') ? null : 'Valid email is required.',
    pin: (v: { email: string; pin: string }) =>
      /^\d{6}$/.test(v.pin) ? null : 'PIN must be 6 digits.',
  };

  it('validates single fields and all fields consistently', () => {
    expect(validateSingleField('email', { email: 'bad', pin: '123456' }, validators)).toBe(
      'Valid email is required.',
    );
    expect(validateAllFields({ email: 'bad', pin: '12' }, validators)).toEqual({
      email: 'Valid email is required.',
      pin: 'PIN must be 6 digits.',
    });
    expect(validateAllFields({ email: 'a@b.com', pin: '123456' }, validators)).toEqual({});
  });

  it('maps server fieldErrors to known fields and leaves unknown ones as summary', () => {
    const mapped = extractServerFieldErrors(
      {
        message: 'Request could not be processed',
        fieldErrors: { email: 'Invalid email address', extra: 'Unexpected field error' },
      },
      ['email', 'pin'],
    );
    expect(mapped.fieldErrors).toEqual({ email: 'Invalid email address' });
    expect(mapped.message).toBe('Unexpected field error');
  });
});
