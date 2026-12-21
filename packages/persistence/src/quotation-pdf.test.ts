import { describe, expect, it } from 'vitest';
import type { AdminQuotationDetail } from '@palnadu/contracts';
import { measureHelveticaWidthPt, renderQuotationPdf } from './quotation-pdf.js';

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
    expect(pdfText).not.toContain('Quotation / Site Address:');
  });

  it('wraps long customer quotation addresses without truncation or missing-field noise', () => {
    const quotation: AdminQuotationDetail = {
      id: '00000000-0000-4000-8000-000000000020',
      referenceNumber: 'QT-2026-ADDR9',
      customerName: 'Sri Sai Infrastructure & Surveillance Solutions Private Limited',
      customerEmail: null,
      customerPhone: '+919848012345',
      customerAddress: {
        line1:
          'Plot No. 142-B, Industrial Development Park Phase III, Opposite Regional Transport Office Main Gate',
        line2: null,
        landmark: null,
        city: 'Peapully',
        state: 'Andhra Pradesh',
        postalCode: '518221',
        country: 'India',
      },
      customerNotes: null,
      status: 'issued',
      revisionNumber: 2,
      deliveryStatus: 'not_applicable',
      deliveryProviderId: null,
      deliveryError: null,
      deliveryAttempts: 0,
      lastDeliveryAttemptAt: null,
      subtotalPaise: 100000,
      discountTotalPaise: 0,
      grandTotalPaise: 100000,
      items: [
        {
          id: '00000000-0000-4000-8000-000000000021',
          productId: null,
          itemType: 'unlisted',
          pricingStatus: 'quoted',
          productName: '8CH PoE NVR',
          productSlug: 'custom',
          variantId: null,
          variantModel: null,
          sku: null,
          unit: 'piece',
          quantity: 1,
          mrpPaise: 100000,
          offerPricePaise: 100000,
          discountType: 'none',
          discountValue: 0,
          discountAmountPaise: 0,
          finalUnitPricePaise: 100000,
          lineTotalPaise: 100000,
        },
      ],
      companySnapshot: null,
      createdAt: '2026-01-02T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };

    const pdfText = renderQuotationPdf(quotation).toString('utf8');
    expect(pdfText).toContain('Quotation / Site Address:');
    expect(pdfText).toContain('Industrial Development Park Phase III');
    expect(pdfText).toContain('Opposite Regional Transport');
    expect(pdfText).toContain('Office Main Gate');
    expect(pdfText).toContain('Peapully, Andhra Pradesh - 518221, India');
    expect(pdfText).toContain('Grand Total: INR 1000.00');
    expect(pdfText).not.toContain('null');
    expect(pdfText).not.toContain('undefined');
    const tjLines = Array.from(pdfText.matchAll(/\(([^)]*)\) Tj/g), (m) => m[1] ?? '');
    expect(tjLines.length).toBeGreaterThan(5);
    for (const line of tjLines) {
      expect(measureHelveticaWidthPt(line)).toBeLessThanOrEqual(505.5);
    }
  });

  it('wraps wide uppercase unbroken strings by glyph width and handles Unicode/Telugu safely', () => {
    const unbrokenSiteId = `SITE-${'W'.repeat(90)}-UNIT42`;
    const quotation: AdminQuotationDetail = {
      id: '00000000-0000-4000-8000-000000000030',
      referenceNumber: 'QT-2026-UNI01',
      customerName: 'Smt. లక్ష్మి – Palnadu Projects',
      customerEmail: null,
      customerPhone: '+919848099999',
      customerAddress: {
        line1: 'హైదరాబాద్ రోడ్డు నం. 4',
        line2: unbrokenSiteId,
        landmark: 'Near Café & ₹100 Tower',
        city: 'Narasaraopet',
        state: 'Andhra Pradesh',
        postalCode: '522601',
        country: 'India',
      },
      customerNotes: null,
      status: 'issued',
      revisionNumber: 1,
      deliveryStatus: 'not_applicable',
      deliveryProviderId: null,
      deliveryError: null,
      deliveryAttempts: 0,
      lastDeliveryAttemptAt: null,
      subtotalPaise: 25000,
      discountTotalPaise: 0,
      grandTotalPaise: 25000,
      items: [],
      companySnapshot: null,
      createdAt: '2026-01-02T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    };

    const pdfBuf = renderQuotationPdf(quotation);
    const pdfText = pdfBuf.toString('utf8');
    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText).toContain('Quotation / Site Address:');
    expect(pdfText).toContain('Customer: Smt. - Palnadu Projects');
    expect(pdfText).toContain('Near Cafe & Rs. 100 Tower');
    expect(pdfText).toContain('[Telugu/non-Latin omitted - use Web/Print]');
    expect(pdfText).not.toContain('null');
    const tjLines = Array.from(pdfText.matchAll(/\(([^)]*)\) Tj/g), (m) => m[1] ?? '');
    expect(tjLines.length).toBeGreaterThan(6);
    for (const line of tjLines) {
      expect(measureHelveticaWidthPt(line)).toBeLessThanOrEqual(505.5);
    }
  });
});
