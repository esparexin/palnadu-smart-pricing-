import { LEGAL_DOCUMENT_VERSIONS } from './shops.js';

/**
 * Canonical Single Source of Truth (SSOT) for SmartQuote platform branding,
 * public contact channels, and legal document versioning.
 */
export const SMARTQUOTE_BRAND = {
  name: 'SmartQuote',
  poweredBy: 'Palnadu.dev',
  fullTitle: 'SmartQuote — Powered by Palnadu.dev',
  shortMark: 'SQ',
  tagline: 'Digital Product Catalogues & Instant Multi-Item Quotations for Growing Businesses',
  description:
    'Launch a branded online product catalogue, protect your private pricing, and turn customer enquiries into accurate multi-item quotations in minutes.',
  supportEmail: 'support@palnadu.dev',
  contactEmail: 'hello@palnadu.dev',
  websiteUrl: 'https://palnadu.dev',
  legalVersions: LEGAL_DOCUMENT_VERSIONS,
} as const;

export type SmartQuoteBrand = typeof SMARTQUOTE_BRAND;
