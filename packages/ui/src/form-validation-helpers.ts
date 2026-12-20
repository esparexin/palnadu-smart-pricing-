'use client';

export type FieldValidator<TValues> = (values: TValues) => string | null;
export type FieldValidatorMap<TValues, K extends string> = Partial<
  Record<K, FieldValidator<TValues>>
>;

export function validateSingleField<TValues, K extends string>(
  field: K,
  values: TValues,
  validators: FieldValidatorMap<TValues, K>,
): string | null {
  const fn = validators[field];
  return fn ? fn(values) : null;
}

export function validateAllFields<TValues, K extends string>(
  values: TValues,
  validators: FieldValidatorMap<TValues, K>,
): Partial<Record<K, string>> {
  const next: Partial<Record<K, string>> = {};
  for (const key of Object.keys(validators) as K[]) {
    const issue = validateSingleField(key, values, validators);
    if (issue) {
      next[key] = issue;
    }
  }
  return next;
}

export function extractServerFieldErrors<K extends string>(
  err: unknown,
  knownFields: readonly K[],
): { fieldErrors: Partial<Record<K, string>>; message: string | null } {
  if (typeof err !== 'object' || err === null) {
    return { fieldErrors: {}, message: null };
  }
  const record = err as Record<string, unknown>;
  const rawMessage = typeof record.message === 'string' && record.message ? record.message : null;
  const rawMap = record.fieldErrors;
  if (typeof rawMap !== 'object' || rawMap === null) {
    return { fieldErrors: {}, message: rawMessage };
  }

  const mapped: Partial<Record<K, string>> = {};
  const extras: string[] = [];
  for (const [key, val] of Object.entries(rawMap as Record<string, unknown>)) {
    if (typeof val !== 'string' || !val) continue;
    if ((knownFields as readonly string[]).includes(key)) {
      mapped[key as K] = val;
    } else {
      extras.push(val);
    }
  }

  const hasFieldMapped = Object.keys(mapped).length > 0;
  const message = hasFieldMapped ? (extras[0] ?? null) : (extras[0] ?? rawMessage);
  return { fieldErrors: mapped, message };
}

export function focusFieldById(id: string | undefined): void {
  if (!id || typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (el instanceof HTMLElement) {
    el.focus();
  }
}
