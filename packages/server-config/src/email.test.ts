import { describe, expect, it } from 'vitest';
import { parseServerConfig } from './index.js';

const BASE = { DATABASE_URL: 'postgres://user:pass@localhost:5432/catalog' };

describe('email server configuration', () => {
  it('defaults to disabled email provider', () => {
    const config = parseServerConfig(BASE);
    expect(config.email).toEqual({ provider: 'disabled' });
  });

  it('requires EMAIL_FROM and RESEND_API_KEY when EMAIL_PROVIDER is resend', () => {
    expect(() => parseServerConfig({ ...BASE, EMAIL_PROVIDER: 'resend' })).toThrow(/EMAIL_FROM/);
    expect(() =>
      parseServerConfig({ ...BASE, EMAIL_PROVIDER: 'resend', EMAIL_FROM: 'noreply@palnadu.dev' }),
    ).toThrow(/RESEND_API_KEY/);

    const valid = parseServerConfig({
      ...BASE,
      EMAIL_PROVIDER: 'resend',
      EMAIL_FROM: 'noreply@palnadu.dev',
      RESEND_API_KEY: 're_test_key',
    });
    expect(valid.email).toEqual({
      provider: 'resend',
      from: 'noreply@palnadu.dev',
      resendApiKey: 're_test_key',
    });
  });

  it('validates EMAIL_WEBHOOK_URL when EMAIL_PROVIDER is webhook', () => {
    expect(() =>
      parseServerConfig({
        ...BASE,
        EMAIL_PROVIDER: 'webhook',
        EMAIL_FROM: 'noreply@palnadu.dev',
        EMAIL_WEBHOOK_URL: 'ftp://invalid.test',
      }),
    ).toThrow(/EMAIL_WEBHOOK_URL/);

    const valid = parseServerConfig({
      ...BASE,
      EMAIL_PROVIDER: 'webhook',
      EMAIL_FROM: 'noreply@palnadu.dev',
      EMAIL_WEBHOOK_URL: 'https://mailer.example.test/send',
      EMAIL_WEBHOOK_SECRET: 'secret-123',
    });
    expect(valid.email.provider).toBe('webhook');
  });
});
