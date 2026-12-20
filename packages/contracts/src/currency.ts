export interface CurrencyFormatOptions {
  currency?: string;
  locale?: string;
  maximumFractionDigits?: number;
}

export function formatCurrencyFromPaise(
  paise: number,
  options: CurrencyFormatOptions = {},
): string {
  const { currency = 'INR', locale = 'en-IN', maximumFractionDigits = 2 } = options;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits,
  }).format(paise / 100);
}

/** Formats integer paise into a two-decimal rupee string without a currency symbol. */
export function formatPaiseDecimal(paise: number): string {
  return (paise / 100).toFixed(2);
}

/** Formats integer paise as an exact two-decimal INR label (`₹X.YY`). */
export function formatInrFromPaise(paise: number): string {
  return `₹${formatPaiseDecimal(paise)}`;
}

/** Formats integer paise into a numeric string suitable for rupee form inputs. */
export function paiseToRupeeInput(paise: number, blankIfZero = true): string {
  return paise > 0 || !blankIfZero ? formatPaiseDecimal(paise) : '';
}

/** Converts a rupee amount into integer paise (returns NaN for non-numeric strings). */
export function rupeesToPaise(input: string | number): number {
  if (typeof input === 'number') {
    return Number.isFinite(input) ? Math.round(input * 100) : NaN;
  }
  const trimmed = input.trim();
  if (!trimmed) return NaN;
  const numeric = Number(trimmed);
  return Number.isFinite(numeric) ? Math.round(numeric * 100) : NaN;
}

/** Formats an ISO timestamp or Date for UI display. */
export function formatDateDisplay(value: string | Date, locale?: string): string {
  return new Date(value).toLocaleDateString(locale);
}
