import { randomUUID } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import type { AdminQuotationDetail } from '@palnadu/contracts';
import {
  buildIssuedQuotationEmailTemplate,
  buildVerifyEmailTemplate,
  sendMsg91Email,
} from './email-msg91.js';
import { renderQuotationPdf } from './quotation-pdf.js';

describe('MSG91 email adapter & quotation PDF', () => {
  it('skips sending cleanly when email delivery is disabled', async () => {
    const fetchSpy = vi.fn();
    const res = await sendMsg91Email(
      {
        enabled: false,
        provider: 'msg91',
        fromName: 'Palnadu',
        endpoint: 'https://control.msg91.com/api/v5/email/send',
      },
      { toEmail: 'buyer@example.com', subject: 'Hi', html: '<p>Hi</p>' },
      fetchSpy as unknown as typeof fetch,
    );
    expect(res).toEqual({ ok: false, skipped: true, error: 'Email delivery is disabled' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('sends payload to MSG91 v5 endpoint and handles HTTP failures safely', async () => {
    const fetchOk = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    const cfg = {
      enabled: true,
      provider: 'msg91' as const,
      authKey: 'secret-auth-key',
      fromEmail: 'quotes@palnadusmart.in',
      fromName: 'Palnadu Smart Pricing',
      domain: 'palnadusmart.in',
      endpoint: 'https://control.msg91.com/api/v5/email/send',
    };

    const okRes = await sendMsg91Email(
      cfg,
      { toEmail: 'buyer@example.com', toName: 'Buyer', subject: 'Test', html: '<p>Link</p>' },
      fetchOk as unknown as typeof fetch,
    );
    expect(okRes.ok).toBe(true);
    expect(fetchOk).toHaveBeenCalledWith(
      'https://control.msg91.com/api/v5/email/send',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ authkey: 'secret-auth-key' }),
      }),
    );

    const fetchFail = vi.fn().mockResolvedValue(new Response('Bad gateway', { status: 502 }));
    const failRes = await sendMsg91Email(
      cfg,
      { toEmail: 'buyer@example.com', subject: 'Test', html: '<p>Link</p>' },
      fetchFail as unknown as typeof fetch,
    );
    expect(failRes.ok).toBe(false);
    expect(failRes.error).toContain('502');
  });

  it('keeps confidential pricing and quotation references out of verify emails', () => {
    const tpl = buildVerifyEmailTemplate('https://app.example/quotations?token=abc', 'Ravi');
    expect(tpl.html).toContain('Verify Email Address');
    expect(tpl.html).not.toContain('INR');

    const issuedTpl = buildIssuedQuotationEmailTemplate(
      'ENQ-20261215-ABCD',
      'https://app.example/quotations?token=xyz',
      'Ravi',
    );
    expect(issuedTpl.subject).toContain('ENQ-20261215-ABCD');
    expect(issuedTpl.html).toContain('View, Print & Download Quotation PDF');
  });

  it('renders a valid multi-page PDF buffer from persisted quotation snapshots', () => {
    const items = Array.from({ length: 55 }, (_, i) => ({
      id: randomUUID(),
      productId: randomUUID(),
      productName: `Security Camera ${i + 1}`,
      productSlug: `cam-${i + 1}`,
      variantId: null,
      variantModel: '4MP',
      sku: `CAM-${i + 1}`,
      unit: 'piece',
      quantity: 2,
      mrpPaise: 500000,
      offerPricePaise: 400000,
      discountType: 'none' as const,
      discountValue: 0,
      discountAmountPaise: 0,
      finalUnitPricePaise: 400000,
      lineTotalPaise: 800000,
    }));
    const quote: AdminQuotationDetail = {
      id: randomUUID(),
      referenceNumber: 'ENQ-20261215-PDF1',
      customerName: 'Apex Industries',
      customerEmail: 'buyer@apex.example',
      customerPhone: '+919876543210',
      customerNotes: null,
      status: 'issued',
      deliveryStatus: 'not_applicable',
      deliveryProviderId: null,
      deliveryError: null,
      deliveryAttempts: 0,
      lastDeliveryAttemptAt: null,
      emailDeliveryStatus: 'not_applicable',
      emailDeliveryError: null,
      emailVerifiedAt: null,
      subtotalPaise: 44000000,
      discountTotalPaise: 0,
      grandTotalPaise: 44000000,
      items,
      companySnapshot: {
        companyName: 'Palnadu Solar & Electricals',
        tradingName: null,
        registeredAddress: null,
        contactEmail: 'sales@palnadusmart.in',
        contactPhone: null,
        websiteUrl: null,
        gstin: '37AAAAA0000A1Z5',
        logoUrl: null,
        quotationTerms: 'Valid 15 days',
        bankDetails: null,
        updatedAt: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const buf = renderQuotationPdf(quote);
    const text = buf.toString('utf8');
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('ENQ-20261215-PDF1');
    expect(text).toContain('/Count 2');
    expect(text).toContain('%%EOF');
  });
});
