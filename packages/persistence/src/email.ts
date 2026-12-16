import type { EmailConfig } from '@palnadu/server-config';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface EmailDeliveryResult {
  sent: boolean;
  provider: EmailConfig['provider'];
}

export interface EmailDeliveryPort {
  send(message: EmailMessage): Promise<EmailDeliveryResult>;
}

export function createEmailDeliveryAdapter(
  config: EmailConfig,
  fetchFn: typeof fetch = fetch,
): EmailDeliveryPort {
  return {
    async send(message: EmailMessage): Promise<EmailDeliveryResult> {
      if (config.provider === 'disabled') {
        return { sent: false, provider: 'disabled' };
      }

      if (config.provider === 'resend' && config.resendApiKey && config.from) {
        const res = await fetchFn('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${config.resendApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: config.from,
            to: [message.to],
            subject: message.subject,
            text: message.text,
            ...(message.html ? { html: message.html } : {}),
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) {
          throw new Error(`Email provider rejected request (${res.status})`);
        }
        return { sent: true, provider: 'resend' };
      }

      if (config.provider === 'webhook' && config.webhookUrl && config.from) {
        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        if (config.webhookSecret) {
          headers['x-webhook-secret'] = config.webhookSecret;
        }
        const res = await fetchFn(config.webhookUrl, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            from: config.from,
            to: message.to,
            subject: message.subject,
            text: message.text,
            ...(message.html ? { html: message.html } : {}),
          }),
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) {
          throw new Error(`Email webhook failed (${res.status})`);
        }
        return { sent: true, provider: 'webhook' };
      }

      return { sent: false, provider: config.provider };
    },
  };
}
