const NOW = '2026-12-20T00:00:00.000Z';
const PROD_1_ID = '44444444-4444-4444-8444-444444444441';
export const FIXTURE_QUOTE_ID = '77777777-7777-4777-8777-777777777777';

export const FIXTURE_GUEST_PROFILE = {
  id: '88888888-8888-4888-8888-888888888888',
  customerName: 'Test Customer',
  customerEmail: 'customer@example.com',
  customerPhone: '+91 98888 88888',
  expiresAt: '2026-12-27T00:00:00.000Z',
};

export const FIXTURE_GUEST_QUOTATIONS = [
  {
    id: FIXTURE_QUOTE_ID,
    referenceNumber: 'SQ-2026-0001',
    customerName: 'Test Customer',
    customerEmail: 'customer@example.com',
    customerPhone: '+91 98888 88888',
    customerNotes: 'Demo verification quotation',
    status: 'issued',
    revisionNumber: 1,
    expectedResponseText: 'Within 24 hours',
    requestedItems: [
      {
        id: '99999999-9999-4999-8999-999999999991',
        productId: PROD_1_ID,
        itemType: 'catalogue',
        pricingStatus: 'quoted',
        productName: '2MP Fixed Dome Network Camera',
        productSlug: 'demo-dome-camera',
        variantId: null,
        variantModel: 'DS-DEMO-201',
        requestedSpecs: null,
        sku: null,
        unit: 'piece',
        quantity: 2,
      },
    ],
    issuedDocument: null,
    createdAt: NOW,
    updatedAt: NOW,
  },
];

export const FIXTURE_QUOTATION_METRICS = {
  totalRequestsReceived: 1,
  totalQuotationsGenerated: 1,
  totalQuotationValuePaise: 240000,
  frequentlyRequestedProducts: [],
};

export const FIXTURE_QUOTATIONS = [
  {
    id: FIXTURE_QUOTE_ID,
    referenceNumber: 'SQ-2026-0001',
    customerName: 'Test Customer',
    customerEmail: 'customer@example.com',
    customerPhone: '+91 98888 88888',
    customerNotes: 'Demo verification quotation',
    status: 'issued',
    revisionNumber: 1,
    expectedResponseText: 'Within 24 hours',
    deliveryStatus: 'not_applicable',
    deliveryProviderId: null,
    deliveryError: null,
    deliveryAttempts: 0,
    lastDeliveryAttemptAt: null,
    subtotalPaise: 240000,
    discountTotalPaise: 0,
    grandTotalPaise: 240000,
    items: [
      {
        id: '99999999-9999-4999-8999-999999999991',
        productId: PROD_1_ID,
        itemType: 'catalogue',
        pricingStatus: 'quoted',
        productName: '2MP Fixed Dome Network Camera',
        productSlug: 'demo-dome-camera',
        variantId: null,
        variantModel: 'DS-DEMO-201',
        requestedSpecs: null,
        sku: null,
        unit: 'piece',
        quantity: 2,
        mrpPaise: 125000,
        offerPricePaise: 120000,
        discountType: 'none',
        discountValue: 0,
        discountAmountPaise: 0,
        finalUnitPricePaise: 120000,
        lineTotalPaise: 240000,
      },
    ],
    createdAt: NOW,
    updatedAt: NOW,
  },
];
