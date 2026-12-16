import { z } from 'zod';

export const EmailProviderSchema = z.enum(['disabled', 'resend', 'webhook']);

export interface EmailConfig {
  provider: 'disabled' | 'resend' | 'webhook';
  from?: string;
  resendApiKey?: string;
  webhookUrl?: string;
  webhookSecret?: string;
}

export const emailServerEnvSchema = {
  EMAIL_PROVIDER: EmailProviderSchema.default('disabled'),
  EMAIL_FROM: z.string().trim().optional(),
  RESEND_API_KEY: z.string().trim().optional(),
  EMAIL_WEBHOOK_URL: z.string().trim().optional(),
  EMAIL_WEBHOOK_SECRET: z.string().trim().optional(),
};

export function resolveEmailConfig(d: {
  EMAIL_PROVIDER: 'disabled' | 'resend' | 'webhook';
  EMAIL_FROM?: string;
  RESEND_API_KEY?: string;
  EMAIL_WEBHOOK_URL?: string;
  EMAIL_WEBHOOK_SECRET?: string;
}): EmailConfig {
  if (d.EMAIL_PROVIDER === 'disabled') {
    return { provider: 'disabled' };
  }
  if (!d.EMAIL_FROM || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.EMAIL_FROM)) {
    throw new Error(
      'Invalid server configuration: EMAIL_FROM must be a valid email address when EMAIL_PROVIDER is enabled',
    );
  }
  if (d.EMAIL_PROVIDER === 'resend') {
    if (!d.RESEND_API_KEY) {
      throw new Error(
        'Invalid server configuration: RESEND_API_KEY is required when EMAIL_PROVIDER is resend',
      );
    }
    return { provider: 'resend', from: d.EMAIL_FROM, resendApiKey: d.RESEND_API_KEY };
  }
  if (!d.EMAIL_WEBHOOK_URL) {
    throw new Error(
      'Invalid server configuration: EMAIL_WEBHOOK_URL is required when EMAIL_PROVIDER is webhook',
    );
  }
  let parsed: URL;
  try {
    parsed = new URL(d.EMAIL_WEBHOOK_URL);
  } catch {
    throw new Error('Invalid server configuration: EMAIL_WEBHOOK_URL must be a valid URL');
  }
  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Invalid server configuration: EMAIL_WEBHOOK_URL must use http or https');
  }
  return {
    provider: 'webhook',
    from: d.EMAIL_FROM,
    webhookUrl: d.EMAIL_WEBHOOK_URL,
    webhookSecret: d.EMAIL_WEBHOOK_SECRET,
  };
}
