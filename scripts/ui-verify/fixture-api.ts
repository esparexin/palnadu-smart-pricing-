import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import {
  FIXTURE_ADMIN_PRODUCTS,
  FIXTURE_ADMIN_USER,
  FIXTURE_BRANDS,
  FIXTURE_CATEGORIES,
  FIXTURE_GUEST_PROFILE,
  FIXTURE_GUEST_QUOTATIONS,
  FIXTURE_MODELS,
  FIXTURE_PUBLIC_PRODUCTS,
  FIXTURE_PUBLIC_SHOP,
  FIXTURE_QUOTATION_METRICS,
  FIXTURE_QUOTATIONS,
  FIXTURE_QUOTE_ID,
  FIXTURE_SHOP,
  FIXTURE_UNITS,
} from './fixtures.ts';

const NOW = '2026-12-20T00:00:00.000Z';

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

const PUBLIC_STATIC_ROUTES: Record<string, unknown> = {
  '/api/v1/public/shop': FIXTURE_PUBLIC_SHOP,
  '/api/v1/public/shops': {
    items: [{ slug: FIXTURE_SHOP.slug, name: FIXTURE_SHOP.name, isDefault: false, updatedAt: NOW }],
  },
  '/api/v1/public/categories': FIXTURE_CATEGORIES,
  '/api/v1/public/brands': FIXTURE_BRANDS,
  '/api/v1/public/guest/quotations': {
    profile: FIXTURE_GUEST_PROFILE,
    quotations: FIXTURE_GUEST_QUOTATIONS,
  },
};

function handlePublicRequest(path: string, method: string, url: URL, res: ServerResponse): boolean {
  if (path in PUBLIC_STATIC_ROUTES) {
    sendJson(res, 200, PUBLIC_STATIC_ROUTES[path]);
    return true;
  }
  if (path === '/api/v1/public/products') {
    const q = (url.searchParams.get('q') ?? '').trim().toLowerCase();
    const items = q
      ? FIXTURE_PUBLIC_PRODUCTS.filter(
          (p) => p.name.toLowerCase().includes(q) || p.model.toLowerCase().includes(q),
        )
      : FIXTURE_PUBLIC_PRODUCTS;
    sendJson(res, 200, { items, total: items.length });
    return true;
  }
  if (path.startsWith('/api/v1/public/products/') && path.endsWith('/recommendations')) {
    sendJson(res, 200, [
      { relationshipType: 'complementary', product: FIXTURE_PUBLIC_PRODUCTS[1], notes: null },
    ]);
    return true;
  }
  if (path.startsWith('/api/v1/public/products/')) {
    const slug = decodeURIComponent(path.replace('/api/v1/public/products/', ''));
    const found = FIXTURE_PUBLIC_PRODUCTS.find((p) => p.slug === slug);
    sendJson(res, found ? 200 : 404, found ?? { code: 'NOT_FOUND', message: 'Product not found' });
    return true;
  }
  if (path === '/api/v1/public/enquiries' && method === 'POST') {
    sendJson(res, 201, {
      id: FIXTURE_QUOTE_ID,
      referenceNumber: 'SQ-2026-0001',
      status: 'issued',
      createdAt: NOW,
    });
    return true;
  }
  return false;
}

const ADMIN_STATIC_ROUTES: Record<string, unknown> = {
  '/api/v1/admin/auth/me': FIXTURE_ADMIN_USER,
  '/api/v1/admin/shops': {
    items: [{ ...FIXTURE_SHOP, membership: { role: 'owner', status: 'active' } }],
  },
  '/api/v1/admin/brands': { items: FIXTURE_BRANDS, total: FIXTURE_BRANDS.length },
  '/api/v1/admin/categories': { items: FIXTURE_CATEGORIES, total: FIXTURE_CATEGORIES.length },
  '/api/v1/admin/categories/enabled': { categoryIds: [], isConfigured: false },
  '/api/v1/admin/master-data/units': { items: FIXTURE_UNITS, total: FIXTURE_UNITS.length },
  '/api/v1/admin/master-data/models': { items: FIXTURE_MODELS, total: FIXTURE_MODELS.length },
  '/api/v1/admin/products': {
    items: FIXTURE_ADMIN_PRODUCTS,
    total: FIXTURE_ADMIN_PRODUCTS.length,
  },
  '/api/v1/admin/quotations': { items: FIXTURE_QUOTATIONS, total: FIXTURE_QUOTATIONS.length },
  [`/api/v1/admin/quotations/${FIXTURE_QUOTE_ID}`]: FIXTURE_QUOTATIONS[0],
  '/api/v1/admin/quotations/metrics': FIXTURE_QUOTATION_METRICS,
  '/api/v1/admin/settings/company': {
    companyName: FIXTURE_SHOP.tradingName,
    tradingName: FIXTURE_SHOP.tradingName,
    registeredAddress: FIXTURE_SHOP.registeredAddress,
    contactEmail: FIXTURE_SHOP.contactEmail,
    contactPhone: FIXTURE_SHOP.contactPhone,
    websiteUrl: FIXTURE_SHOP.websiteUrl,
    gstin: FIXTURE_SHOP.gstin,
    logoUrl: FIXTURE_SHOP.logoUrl,
    quotationTerms: FIXTURE_SHOP.quotationTerms,
    bankDetails: FIXTURE_SHOP.bankDetails,
    autoIssueQuotations: FIXTURE_SHOP.autoIssueQuotations,
    responseTimeframe: FIXTURE_SHOP.responseTimeframe,
  },
  '/api/v1/admin/whatsapp/config': {
    enabled: true,
    phoneNumberId: '100000000000001',
    wabaId: '200000000000002',
    verifiedNumber: '+91 90000 00000',
    verifyToken: 'verify-token-demo',
    hasAccessToken: true,
    hasAppSecret: true,
    humanHandoverEnabled: true,
    webhookUrl: 'https://example.com/api/v1/whatsapp/webhook',
  },
  '/api/v1/admin/whatsapp/messages': [],
  '/api/v1/admin/whatsapp/opt-outs': [],
  '/api/v1/admin/imports/batches': [],
};

function handleRequest(req: IncomingMessage, res: ServerResponse): void {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');
  const path = url.pathname;
  const method = req.method ?? 'GET';

  if (path === '/api/v1/health' || path === '/api/v1/ready') {
    return sendJson(res, 200, { status: 'ok', checks: { database: 'ok' } });
  }
  if (handlePublicRequest(path, method, url, res)) return;
  if (path === '/api/v1/admin/auth/login' && method === 'POST') {
    return sendJson(res, 200, { user: FIXTURE_ADMIN_USER, expiresAt: '2026-12-21T00:00:00.000Z' });
  }
  if (path in ADMIN_STATIC_ROUTES) return sendJson(res, 200, ADMIN_STATIC_ROUTES[path]);
  return sendJson(res, 200, { items: [], total: 0 });
}

export async function startFixtureApiServer(): Promise<{
  url: string;
  close: () => Promise<void>;
}> {
  const server: Server = createServer(handleRequest);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Failed to bind fixture API server');
  return {
    url: `http://127.0.0.1:${addr.port}`,
    close: () =>
      new Promise<void>((resolve, reject) => server.close((e) => (e ? reject(e) : resolve()))),
  };
}
