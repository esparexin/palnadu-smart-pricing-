import type { ServerConfig } from '@palnadu/server-config';

export interface Msg91SendEmailInput {
  toEmail: string;
  toName?: string | null;
  subject: string;
  html: string;
}

export interface Msg91SendEmailResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildVerifyEmailTemplate(verifyUrl: string, customerName?: string | null) {
  const safeUrl = escapeHtml(verifyUrl);
  const greeting = customerName ? `Hello ${escapeHtml(customerName)},` : 'Hello,';
  return {
    subject: 'Verify your email for Palnadu Smart Pricing',
    html: `<p>${greeting}</p><p>Confirm this email address to receive your issued quotation link and enable cross-device access in Palnadu Smart Pricing:</p><p><a href="${safeUrl}">Verify Email Address</a></p><p>If you did not request a quotation or email verification, you can safely ignore this message.</p>`,
  };
}

export function buildRecoveryEmailTemplate(recoverUrl: string) {
  const safeUrl = escapeHtml(recoverUrl);
  return {
    subject: 'Your Palnadu Smart Pricing quotation access link',
    html: `<p>Hello,</p><p>Use this expiring link to open your verified quotations in Palnadu Smart Pricing:</p><p><a href="${safeUrl}">Open My Quotations</a></p><p>If you did not request access, you can safely ignore this message.</p>`,
  };
}

export function buildIssuedQuotationEmailTemplate(
  referenceNumber: string,
  accessUrl: string,
  customerName?: string | null,
) {
  const safeRef = escapeHtml(referenceNumber);
  const safeUrl = escapeHtml(accessUrl);
  const greeting = customerName ? `Hello ${escapeHtml(customerName)},` : 'Hello,';
  return {
    subject: `Official Quotation ${safeRef} Ready — Palnadu Smart Pricing`,
    html: `<p>${greeting}</p><p>Your quotation <strong>${safeRef}</strong> has been issued by our team.</p><p><a href="${safeUrl}">View, Print & Download Quotation PDF</a></p><p>This secure link is expiring and scoped to your verified email address.</p>`,
  };
}

export async function sendMsg91Email(
  emailConfig: ServerConfig['email'],
  input: Msg91SendEmailInput,
  fetchFn: typeof fetch = fetch,
): Promise<Msg91SendEmailResult> {
  if (!emailConfig.enabled) {
    return { ok: false, skipped: true, error: 'Email delivery is disabled' };
  }
  if (!emailConfig.authKey || !emailConfig.fromEmail) {
    return { ok: false, skipped: true, error: 'MSG91 email credentials are not configured' };
  }

  const payload: Record<string, unknown> = {
    recipients: [
      {
        to: [
          {
            email: input.toEmail,
            ...(input.toName ? { name: input.toName } : {}),
          },
        ],
      },
    ],
    from: {
      email: emailConfig.fromEmail,
      name: emailConfig.fromName,
    },
    subject: input.subject,
    body: {
      type: 'text/html',
      data: input.html,
    },
  };
  if (emailConfig.domain) {
    payload.domain = emailConfig.domain;
  }

  try {
    const response = await fetchFn(emailConfig.endpoint, {
      method: 'POST',
      headers: {
        authkey: emailConfig.authKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const bodyText = await response.text().catch(() => '');
      return {
        ok: false,
        error: `MSG91 email error (${response.status})${bodyText ? `: ${bodyText.slice(0, 160)}` : ''}`,
      };
    }

    return { ok: true };
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network failure sending email via MSG91',
    };
  }
}
