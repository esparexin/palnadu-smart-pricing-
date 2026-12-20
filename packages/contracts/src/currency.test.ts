import { describe, expect, it } from 'vitest';
import {
  formatDateDisplay,
  formatInrFromPaise,
  formatPaiseDecimal,
  paiseToRupeeInput,
  rupeesToPaise,
} from './currency.js';

describe('currency and date helpers', () => {
  it('formats paise into decimal and INR strings consistently', () => {
    expect(formatPaiseDecimal(125050)).toBe('1250.50');
    expect(formatInrFromPaise(999)).toBe('₹9.99');
    expect(paiseToRupeeInput(0)).toBe('');
    expect(paiseToRupeeInput(0, false)).toBe('0.00');
    expect(paiseToRupeeInput(4500)).toBe('45.00');
  });

  it('converts rupee values to integer paise cleanly', () => {
    expect(rupeesToPaise(12.34)).toBe(1234);
    expect(rupeesToPaise(' 199.95 ')).toBe(19995);
    expect(Number.isNaN(rupeesToPaise(''))).toBe(true);
    expect(Number.isNaN(rupeesToPaise('abc'))).toBe(true);
  });

  it('formats ISO timestamps into display date strings', () => {
    const out = formatDateDisplay('2026-12-20T00:00:00.000Z', 'en-IN');
    expect(out.length).toBeGreaterThan(0);
  });
});
