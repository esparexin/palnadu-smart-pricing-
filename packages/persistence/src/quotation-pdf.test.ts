import { describe, expect, it } from 'vitest';
import type { AdminQuotationDetail } from '@palnadu/contracts';
import { renderQuotationPdf } from './quotation-pdf.js';

describe('renderQuotationPdf', () => {
  it('includes shop branding, registeredAddress, websiteUrl, and contact fields in PDF output', () => {
    const quotation: AdminQuotationDetail = {
      id: '00000000-0000-4000-8000-000000000010',
      referenceNumber: 'QT-2026-0001',
      customerName: 'Asha Traders',
      customerEmail: 'asha@example.com',
      customerPhone: '9876543210',
      customerNotes: null,
      status: 'issued',
      revisionNumber: 1,
      deliveryStatus: 'not_applicable',
      deliveryProviderId: null,
      deliveryError: null,
      deliveryAttempts: 0,
      lastDeliveryAttemptAt: null,
      subtotalPaise: 50000,
      discountTotalPaise: 5000,
      grandTotalPaise: 45000,
      items: [
        {
          id: '00000000-0000-4000-8000-000000000011',
          productId: '00000000-0000-4000-8000-000000000012',
          itemType: 'catalogue',
          pricingStatus: 'quoted',
          productName: 'ThinkPad T14',
          productSlug: 'thinkpad-t14',
          variantId: null,
          variantModel: '16GB RAM',
          sku: 'TP-T14',
          unit: 'unit',
          quantity: 1,
          mrpPaise: 50000,
          offerPricePaise: 45000,
          discountType: 'fixed',
          discountValue: 5000,
          discountAmountPaise: 5000,
          finalUnitPricePaise: 45000,
          lineTotalPaise: 45000,
        },
      ],
      companySnapshot: {
        companyName: 'Laptop World Technologies',
        tradingName: 'Laptop World',
        gstin: '36AABCL1234D1Z9',
        registeredAddress: 'Plot 12, Madhapur, Hyderabad',
        contactEmail: 'sales@laptopworld.test',
        contactPhone: '+91 90000 11111',
        websiteUrl: 'https://laptopworld.test',
        logoUrl: null,
        bankDetails: 'HDFC 00012345',
        quotationTerms: 'Valid for 7 days.',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      createdAt: '2026-01-02T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };

    const pdfText = renderQuotationPdf(quotation).toString('utf8');
    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText).toContain('Laptop World Technologies - OFFICIAL QUOTATION');
    expect(pdfText).toContain('Laptop World');
    expect(pdfText).toContain('Plot 12, Madhapur, Hyderabad');
    expect(pdfText).toContain('GSTIN: 36AABCL1234D1Z9');
    expect(pdfText).toContain('sales@laptopworld.test');
    expect(pdfText).toContain('Web: https://laptopworld.test');
  });
});
