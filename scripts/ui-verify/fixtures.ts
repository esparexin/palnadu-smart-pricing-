const NOW = '2026-12-20T00:00:00.000Z';
const SHOP_ID = '11111111-1111-4111-8111-111111111111';
const BRAND_ID = '22222222-2222-4222-8222-222222222222';
const CAT_ID = '33333333-3333-4333-8333-333333333333';
const PROD_1_ID = '44444444-4444-4444-8444-444444444441';
const PROD_2_ID = '44444444-4444-4444-8444-444444444442';
const VAR_2_ID = '55555555-5555-4555-8555-555555555552';
const USER_ID = '66666666-6666-4666-8666-666666666666';

export const FIXTURE_SHOP = {
  id: SHOP_ID,
  name: 'Palnadu Demo Electronics',
  slug: 'palnadu-demo',
  status: 'active',
  isDefault: false,
  tradingName: 'Palnadu Demo Electronics Pvt Ltd',
  registeredAddress: '14 Main Road, Guntur, Andhra Pradesh',
  contactEmail: 'quotes@example.com',
  contactPhone: '+91 90000 00000',
  websiteUrl: 'https://example.com',
  gstin: null,
  logoUrl: null,
  quotationTerms: 'Valid for 7 days.',
  bankDetails: null,
  autoIssueQuotations: true,
  responseTimeframe: 'Within 24 hours',
  termsVersion: '2026-12-16',
  privacyVersion: '2026-12-16',
};

export const FIXTURE_PUBLIC_SHOP = {
  id: FIXTURE_SHOP.id,
  name: FIXTURE_SHOP.name,
  slug: FIXTURE_SHOP.slug,
  isDefault: FIXTURE_SHOP.isDefault,
  tradingName: FIXTURE_SHOP.tradingName,
  registeredAddress: FIXTURE_SHOP.registeredAddress,
  contactEmail: FIXTURE_SHOP.contactEmail,
  contactPhone: FIXTURE_SHOP.contactPhone,
  websiteUrl: FIXTURE_SHOP.websiteUrl,
  logoUrl: FIXTURE_SHOP.logoUrl,
  autoIssueQuotations: FIXTURE_SHOP.autoIssueQuotations,
  responseTimeframe: FIXTURE_SHOP.responseTimeframe,
};

export const FIXTURE_BRANDS = [
  {
    id: BRAND_ID,
    name: 'Hikvision',
    slug: 'hikvision',
    scope: 'shop',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

export const FIXTURE_CATEGORIES = [
  {
    id: CAT_ID,
    name: 'Network Cameras',
    slug: 'network-cameras',
    parentId: null,
    scope: 'shop',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

const UNIT_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1';
const MODEL_ID = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1';

export const FIXTURE_UNITS = [
  {
    id: UNIT_ID,
    shopId: SHOP_ID,
    scope: 'shop',
    visibility: 'private',
    canonicalId: null,
    name: 'Piece',
    symbol: 'pc',
    slug: 'piece',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

export const FIXTURE_MODELS = [
  {
    id: MODEL_ID,
    shopId: SHOP_ID,
    scope: 'shop',
    visibility: 'private',
    canonicalId: null,
    brandId: BRAND_ID,
    categoryId: CAT_ID,
    name: 'DS-DEMO-201',
    slug: 'ds-demo-201',
    modelNumber: 'DS-DEMO-201',
    createdAt: NOW,
    updatedAt: NOW,
  },
];

const SVG_PLACEHOLDER =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240" fill="#e2e8f0"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#475569" font-family="sans-serif" font-size="16">Demo Camera</text></svg>',
  );

export const FIXTURE_PUBLIC_PRODUCTS = [
  {
    id: PROD_1_ID,
    slug: 'demo-dome-camera',
    name: '2MP Fixed Dome Network Camera',
    model: 'DS-DEMO-201',
    description:
      'Compact indoor/outdoor fixed dome network camera for retail and office monitoring.',
    unit: 'piece',
    specifications: { Resolution: '2MP', Lens: '2.8mm' },
    brand: { id: BRAND_ID, name: 'Hikvision', slug: 'hikvision' },
    categories: [{ id: CAT_ID, name: 'Network Cameras', slug: 'network-cameras' }],
    variants: [],
    images: [{ url: SVG_PLACEHOLDER, altText: '2MP Fixed Dome Network Camera', isPrimary: true }],
  },
  {
    id: PROD_2_ID,
    slug: 'demo-bullet-camera',
    name: '4MP IR Bullet Network Camera',
    model: 'DS-DEMO-401',
    description: 'Weatherproof IR bullet network camera with selectable lens options.',
    unit: 'piece',
    specifications: { Resolution: '4MP', Weatherproof: 'IP67' },
    brand: { id: BRAND_ID, name: 'Hikvision', slug: 'hikvision' },
    categories: [{ id: CAT_ID, name: 'Network Cameras', slug: 'network-cameras' }],
    variants: [
      { id: VAR_2_ID, sku: 'DEMO-401-4MM', model: 'DS-DEMO-401-4MM', options: { Lens: '4mm' } },
    ],
    images: [{ url: SVG_PLACEHOLDER, altText: '4MP IR Bullet Network Camera', isPrimary: true }],
  },
];

export const FIXTURE_ADMIN_USER = {
  id: USER_ID,
  email: 'owner@example.com',
  name: 'Demo Shop Owner',
  status: 'active',
  accountType: 'shop_owner',
  emailVerifiedAt: NOW,
  permissions: [
    'shop:manage',
    'admin:manage',
    'catalogue:read',
    'catalogue:manage',
    'pricing:manage',
    'quotations:read',
    'quotations:manage',
    'settings:read',
    'settings:manage',
  ],
  createdAt: NOW,
  updatedAt: NOW,
};

export {
  FIXTURE_GUEST_PROFILE,
  FIXTURE_GUEST_QUOTATIONS,
  FIXTURE_QUOTATION_METRICS,
  FIXTURE_QUOTATIONS,
  FIXTURE_QUOTE_ID,
} from './quotation-fixtures.ts';

export const FIXTURE_ADMIN_PRODUCTS = FIXTURE_PUBLIC_PRODUCTS.map((p, idx) => ({
  id: p.id,
  brandId: p.brand?.id ?? null,
  templateId: null,
  name: p.name,
  slug: p.slug,
  model: p.model,
  unit: p.unit,
  status: 'published' as const,
  mrpPaise: 250000 + idx * 50000,
  offerPricePaise: 240000 + idx * 45000,
  discountType: 'none' as const,
  discountValue: 0,
  createdAt: NOW,
  updatedAt: NOW,
}));
