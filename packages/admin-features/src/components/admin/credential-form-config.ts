import { PASSWORD_POLICY, PIN_POLICY } from '@palnadu/contracts';

export const PIN_UI = {
  heading: 'Change 6-Digit Security PIN',
  subtitle: `Use ${PIN_POLICY.LENGTH} numeric digits. Updating your PIN revokes other active sessions.`,
  currentLabel: 'Current 6-Digit PIN',
  newLabel: 'New 6-Digit PIN',
  confirmLabel: 'Confirm New 6-Digit PIN',
  button: 'Update PIN',
  success: '6-digit PIN updated. All other active sessions have been signed out.',
  inputMode: 'numeric' as const,
  minLength: PIN_POLICY.LENGTH,
  maxLength: PIN_POLICY.LENGTH,
};

export const PASSWORD_UI = {
  heading: 'Change Password',
  subtitle: `Use ${PASSWORD_POLICY.MIN_LENGTH}–${PASSWORD_POLICY.MAX_LENGTH} characters. Changing your password revokes other active sessions.`,
  currentLabel: 'Current Password',
  newLabel: 'New Password',
  confirmLabel: 'Confirm New Password',
  button: 'Update Password',
  success: 'Password updated. All other active sessions have been signed out.',
  inputMode: 'text' as const,
  minLength: PASSWORD_POLICY.MIN_LENGTH,
  maxLength: PASSWORD_POLICY.MAX_LENGTH,
};

export const LOGIN_CREDENTIAL_CONFIG = {
  pin: {
    field: '6-Digit Security PIN',
    resetText: 'Reset PIN',
    name: 'pin',
    inputMode: 'numeric' as const,
    pattern: '\\d{6}',
    maxLength: PIN_POLICY.LENGTH,
    placeholder: '••••••',
    extraClass: 'font-mono tracking-[0.3em]',
  },
  password: {
    field: 'Password',
    resetText: 'Forgot password?',
    name: 'password',
    inputMode: 'text' as const,
    pattern: undefined,
    maxLength: undefined,
    placeholder: undefined,
    extraClass: '',
  },
};

export const sanitizeCredentialInput = (val: string, isPinOwner: boolean) =>
  isPinOwner ? val.replace(/\D/g, '').slice(0, PIN_POLICY.LENGTH) : val;
