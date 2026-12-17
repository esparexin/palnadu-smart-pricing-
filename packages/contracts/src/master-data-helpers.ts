import { slugify } from './catalogue.js';
import type { MasterAttributeOption, MasterAttributeValueType } from './master-data.js';

export const MASTER_ATTRIBUTE_VALUE_TYPE_LABELS: Readonly<
  Record<MasterAttributeValueType, string>
> = {
  text: 'Text',
  number: 'Number',
  boolean: 'Yes / No',
  select: 'Single Select',
  multi_select: 'Multi Select',
};

/** Parses comma-separated option labels into unique slug-keyed options. */
export function parseAttributeOptionsCsv(csv: string): MasterAttributeOption[] {
  const seen = new Set<string>();
  const options: MasterAttributeOption[] = [];
  for (const raw of csv.split(',')) {
    const label = raw.trim();
    if (!label) continue;
    const value = slugify(label) || label.toLowerCase();
    if (seen.has(value)) continue;
    seen.add(value);
    options.push({ value, label });
  }
  return options;
}

export function formatAttributeOptionsCsv(options: readonly MasterAttributeOption[]): string {
  return options.map((opt) => opt.label).join(', ');
}

/** Converts legacy null DB values on non-nullable optional schema fields to undefined. */
export function nullToUndefined<T>(value: T | null | undefined): T | undefined {
  return value === null ? undefined : value;
}

/** Strips undefined keys from an object to uphold optional-field undefined discipline. */
export function omitUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
  const result: Partial<T> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      (result as Record<string, unknown>)[key] = value;
    }
  }
  return result;
}
