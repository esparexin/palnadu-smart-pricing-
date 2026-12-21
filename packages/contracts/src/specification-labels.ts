import {
  DEPRECATED_CAMERA_SPEC_KEYS,
  SPEC_KEY_LABELS,
  SPEC_UNIT_SUFFIX,
  SPEC_VALUE_LABELS,
} from './specification-label-maps.js';

export interface FormattedSpecRow {
  key: string;
  label: string;
  value: string;
}

const DURATION_UNIT_RE = /^(\d+(?:\.\d+)?)\s*(year|years|yr|yrs|month|months|mo|mos)$/i;

function normalizeWarrantyValue(raw: string): string {
  if (/^\d+(?:\.\d+)?$/.test(raw)) return '';
  const match = DURATION_UNIT_RE.exec(raw);
  if (!match) return raw;
  const amount = match[1];
  const unitRaw = (match[2] ?? '').toLowerCase();
  const isPlural = Number(amount) !== 1;
  const unitLabel = unitRaw.startsWith('y')
    ? isPlural
      ? 'Years'
      : 'Year'
    : isPlural
      ? 'Months'
      : 'Month';
  return `${amount} ${unitLabel}`;
}

function titleCaseSlug(raw: string): string {
  return raw
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function formatSpecificationLabel(key: string): string {
  return SPEC_KEY_LABELS[key] ?? titleCaseSlug(key);
}

function resolveLabelOrUnit(
  key: string,
  str: string,
  options?: { unitSymbol?: string | null; optionLabels?: ReadonlyMap<string, string> },
): string | null {
  const mapped = options?.optionLabels?.get(str) ?? SPEC_VALUE_LABELS[key]?.[str];
  if (mapped) return mapped;
  if (key === 'warranty') return normalizeWarrantyValue(str);
  const suffix = options?.unitSymbol ?? SPEC_UNIT_SUFFIX[key];
  if (suffix && /^-?\d+(?:\.\d+)?$/.test(str)) return `${str} ${suffix}`;
  return /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(str) ? titleCaseSlug(str) : null;
}

/** Formats a single stored specification value into a clean customer-facing label. */
export function formatSpecificationValue(
  key: string,
  val: unknown,
  options?: { unitSymbol?: string | null; optionLabels?: ReadonlyMap<string, string> },
): string {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  const str = String(val).trim();
  if (!str || !/[a-z0-9]/i.test(str)) return '';
  return resolveLabelOrUnit(key, str, options) ?? str;
}

/** Formats stored specification key/value pairs into clean customer-facing labels. */
export function formatProductSpecifications(
  specifications: Record<string, unknown> | undefined | null,
): FormattedSpecRow[] {
  if (!specifications) return [];
  const isCamera = Boolean(specifications['camera-shape']);
  const rows: FormattedSpecRow[] = [];

  for (const [key, raw] of Object.entries(specifications)) {
    if (isCamera && DEPRECATED_CAMERA_SPEC_KEYS.has(key)) continue;
    if (raw === undefined || raw === null) continue;
    const formattedValue = Array.isArray(raw)
      ? raw
          .map((item) => formatSpecificationValue(key, item))
          .filter(Boolean)
          .join(', ')
      : formatSpecificationValue(key, raw);
    if (!formattedValue) continue;
    rows.push({
      key,
      label: formatSpecificationLabel(key),
      value: formattedValue,
    });
  }
  return rows;
}
