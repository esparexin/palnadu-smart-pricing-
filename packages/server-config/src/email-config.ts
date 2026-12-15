import { z } from 'zod';

export interface EmailConfigInput {
  EMAIL_ENABLED: boolean;
  MSG91_AUTH_KEY?: string;
  MSG91_EMAIL_FROM?: string;
  MSG91_EMAIL_FROM_NAME?: string;
  MSG91_EMAIL_DOMAIN?: string;
  MSG91_EMAIL_ENDPOINT?: string;
}

export interface EmailServerConfig {
  enabled: boolean;
  provider: 'msg91';
  authKey?: string;
  fromEmail?: string;
  fromName: string;
  domain?: string;
  endpoint: string;
}

export function resolvePublicAppUrl(raw: string | undefined, nodeEnv: string): string {
  const candidate = raw && raw.length > 0 ? raw : 'http://127.0.0.1:3000';
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error(`Invalid server configuration: PUBLIC_APP_URL: invalid URL "${candidate}"`);
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Invalid server configuration: PUBLIC_APP_URL: must use http or https');
  }
  if (nodeEnv === 'production' && raw && parsed.protocol !== 'https:') {
    throw new Error('Invalid server configuration: PUBLIC_APP_URL: must use https in production');
  }
  return candidate.replace(/\/+$/, '');
}

export function resolveEmailConfig(data: EmailConfigInput): EmailServerConfig {
  const fromEmail = data.MSG91_EMAIL_FROM || undefined;
  if (fromEmail && !z.string().email().safeParse(fromEmail).success) {
    throw new Error('Invalid server configuration: MSG91_EMAIL_FROM: must be a valid email');
  }
  const endpoint = data.MSG91_EMAIL_ENDPOINT || 'https://control.msg91.com/api/v5/email/send';
  try {
    const parsed = new URL(endpoint);
    if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('protocol');
  } catch {
    throw new Error('Invalid server configuration: MSG91_EMAIL_ENDPOINT: must be a valid URL');
  }
  const authKey = data.MSG91_AUTH_KEY || undefined;
  if (data.EMAIL_ENABLED && (!authKey || !fromEmail)) {
    throw new Error(
      'Invalid server configuration: EMAIL_ENABLED is true but MSG91_AUTH_KEY or MSG91_EMAIL_FROM is missing',
    );
  }
  return {
    enabled: data.EMAIL_ENABLED,
    provider: 'msg91',
    authKey,
    fromEmail,
    fromName: data.MSG91_EMAIL_FROM_NAME || 'Palnadu Smart Pricing',
    domain: data.MSG91_EMAIL_DOMAIN || undefined,
    endpoint,
  };
}
