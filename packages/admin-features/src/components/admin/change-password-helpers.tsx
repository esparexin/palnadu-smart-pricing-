import { validateNewPassword, validateNewPin } from '@palnadu/contracts';

export type CredentialValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

export const CREDENTIAL_FIELD_IDS = {
  currentPassword: 'current-password',
  newPassword: 'new-password',
  confirmPassword: 'confirm-password',
} as const;

export function buildChangeCredentialValidators(
  isPinOwner: boolean,
  userEmail?: string,
  userName?: string,
) {
  const kind = isPinOwner ? 'PIN' : 'password';
  return {
    currentPassword: (v: CredentialValues) =>
      v.currentPassword
        ? null
        : isPinOwner
          ? 'Current 6-digit PIN is required.'
          : 'Current password is required.',
    newPassword: (v: CredentialValues) => {
      if (v.newPassword === v.currentPassword && v.currentPassword) {
        return `New ${kind} must be different from your current ${kind}.`;
      }
      return isPinOwner
        ? validateNewPin(v.newPassword)
        : validateNewPassword(v.newPassword, { email: userEmail, name: userName });
    },
    confirmPassword: (v: CredentialValues) =>
      v.newPassword === v.confirmPassword ? null : `New ${kind} and confirmation do not match.`,
  };
}
