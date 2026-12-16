import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENT_VERSIONS, SMARTQUOTE_BRAND } from './index.js';

describe('SMARTQUOTE_BRAND contract SSOT', () => {
  it('exposes consistent SmartQuote — Powered by Palnadu.dev branding and legal versions', () => {
    expect(SMARTQUOTE_BRAND.name).toBe('SmartQuote');
    expect(SMARTQUOTE_BRAND.poweredBy).toBe('Palnadu.dev');
    expect(SMARTQUOTE_BRAND.fullTitle).toBe('SmartQuote — Powered by Palnadu.dev');
    expect(SMARTQUOTE_BRAND.legalVersions).toEqual(LEGAL_DOCUMENT_VERSIONS);
  });
});
