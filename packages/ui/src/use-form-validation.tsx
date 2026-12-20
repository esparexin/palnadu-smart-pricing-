'use client';

import { useCallback, useState } from 'react';
import {
  extractServerFieldErrors,
  focusFieldById,
  validateAllFields,
  validateSingleField,
  type FieldValidator,
  type FieldValidatorMap,
} from './form-validation-helpers';

export {
  extractServerFieldErrors,
  validateAllFields,
  validateSingleField,
  type FieldValidator,
  type FieldValidatorMap,
};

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
      focusFieldById(fieldIds[invalidKeys[0]]);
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
        focusFieldById(fieldIds[firstServerField]);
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
