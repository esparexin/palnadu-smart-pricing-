import {
  isReservedShopSlug,
  PASSWORD_POLICY,
  PIN_POLICY,
  validateNewPassword,
  validateNewPin,
} from '@palnadu/contracts';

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

export function validateLoginInputs(
  email: string,
  credential: string,
  isAdmin: boolean,
): string | null {
  if (!email) return 'Email is required.';
  if (!isAdmin && !/^\d{6}$/.test(credential))
    return `Please enter your ${PIN_POLICY.LENGTH}-digit numeric PIN.`;
  if (isAdmin && !credential) return 'Password is required.';
  return null;
}

export function validateOwnerRegistration(input: {
  name: string;
  email: string;
  pin: string;
  shopName: string;
  shopSlug: string;
  acceptTerms: boolean;
}): string | null {
  if (input.name.trim().length < 2) return 'Your full name must be at least 2 characters.';
  if (!input.email.trim()) return 'Business email is required.';
  const pinIssue = validateNewPin(input.pin);
  if (pinIssue) return pinIssue;
  if (input.shopName.trim().length < 2 || input.shopSlug.trim().length < 2) {
    return 'Shop name and storefront URL slug are required.';
  }
  if (isReservedShopSlug(input.shopSlug.trim().toLowerCase())) {
    return 'That storefront URL slug is reserved. Please choose another.';
  }
  if (!input.acceptTerms) return 'You must accept the Terms & Conditions and Privacy Policy.';
  return null;
}

export function validateCredentialChange(params: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  isPinOwner: boolean;
  email?: string;
  name?: string;
}): string | null {
  const { currentPassword, newPassword, confirmPassword, isPinOwner, email, name } = params;
  const kind = isPinOwner ? 'PIN' : 'password';
  if (!currentPassword)
    return isPinOwner ? 'Current 6-digit PIN is required.' : 'Current password is required.';
  if (newPassword === currentPassword)
    return `New ${kind} must be different from your current ${kind}.`;
  const issue = isPinOwner
    ? validateNewPin(newPassword)
    : validateNewPassword(newPassword, { email, name });
  if (issue) return issue;
  if (newPassword !== confirmPassword) return `New ${kind} and confirmation do not match.`;
  return null;
}

export const sanitizeCredentialInput = (val: string, isPinOwner: boolean) =>
  isPinOwner ? val.replace(/\D/g, '').slice(0, PIN_POLICY.LENGTH) : val;
