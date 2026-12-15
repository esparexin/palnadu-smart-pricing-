import { expect, it } from 'vitest';
import { canTransitionQuotation, QuotationStatusSchema } from './quotations.js';

it('enforces the owner-approved lifecycle including idempotent requests', () => {
  const allowed = new Set([
    'submitted:draft',
    'submitted:issued',
    'submitted:rejected',
    'draft:issued',
    'draft:rejected',
    'issued:delivered',
  ]);
  for (const from of QuotationStatusSchema.options) {
    for (const to of QuotationStatusSchema.options) {
      expect(canTransitionQuotation(from, to)).toBe(from === to || allowed.has(`${from}:${to}`));
    }
  }
});
