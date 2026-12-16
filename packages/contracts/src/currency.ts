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
