'use client';

import { useCallback, useState } from 'react';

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

function focusById(id: string | undefined): void {
  if (!id || typeof document === 'undefined') return;
  const el = document.getElementById(id);
  if (el instanceof HTMLElement) {
    el.focus();
  }
}

export function useFormValidation<TValues, K extends string>({
  validators,
  fieldIds,
}: {
  validators: FieldValidatorMap<TValues, K>;
  fieldIds: Partial<Record<K, string>>;
}) {
  const [touched, setTouched] = useState<Partial<Record<K, boolean>>>({});
  const [errors, setErrors] = useState<Partial<Record<K, string>>>({});
  const [serverErrors, setServerErrors] = useState<Partial<Record<K, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const onFieldBlur = useCallback(
    (field: K, values: TValues) => {
      setTouched((prev) => ({ ...prev, [field]: true }));
      const issue = validateSingleField(field, values, validators);
      setErrors((prev) => {
        const next = { ...prev };
        if (issue) next[field] = issue;
        else delete next[field];
        return next;
      });
    },
    [validators],
  );

  const onFieldChange = useCallback(
    (field: K, values: TValues) => {
      setServerErrors((prev) => {
        if (!(field in prev)) return prev;
        const next = { ...prev };
        delete next[field];
        return next;
      });
      setErrors((prev) => {
        if (!(field in prev) && !touched[field]) return prev;
        const issue = validateSingleField(field, values, validators);
        const next = { ...prev };
        if (issue) next[field] = issue;
        else delete next[field];
        return next;
      });
    },
    [touched, validators],
  );

  const validateForm = useCallback(
    (values: TValues): boolean => {
      setFormError(null);
      setServerErrors({});
      const nextErrors = validateAllFields(values, validators);
      const invalidKeys = Object.keys(nextErrors) as K[];
      if (invalidKeys.length === 0) {
        setErrors({});
        return true;
      }
      const nextTouched: Partial<Record<K, boolean>> = {};
      for (const key of invalidKeys) nextTouched[key] = true;
      setTouched((prev) => ({ ...prev, ...nextTouched }));
      setErrors(nextErrors);
      focusById(fieldIds[invalidKeys[0]]);
      return false;
    },
    [fieldIds, validators],
  );

  const applyServerError = useCallback(
    (err: unknown, fallbackMessage: string) => {
      const known = Object.keys(fieldIds) as K[];
      const { fieldErrors, message } = extractServerFieldErrors(err, known);
      setServerErrors(fieldErrors);
      const firstServerField = (Object.keys(fieldErrors) as K[])[0];
      if (firstServerField) {
        focusById(fieldIds[firstServerField]);
      }
      setFormError(firstServerField ? message : (message ?? fallbackMessage));
    },
    [fieldIds],
  );

  const resetValidation = useCallback(() => {
    setTouched({});
    setErrors({});
    setServerErrors({});
    setFormError(null);
  }, []);

  const getError = useCallback(
    (field: K): string | null => errors[field] ?? serverErrors[field] ?? null,
    [errors, serverErrors],
  );

  return {
    formError,
    setFormError,
    getError,
    onFieldBlur,
    onFieldChange,
    validateForm,
    applyServerError,
    resetValidation,
  };
}
