import React from 'react';

export function fieldInputClass(
  hasError: boolean,
  _accent: 'emerald' | 'blue' = 'emerald',
  extra = '',
): string {
  const focusStyle = 'border-line-strong focus:border-accent focus:ring-accent-focus';
  const errorStyle = 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-600';

  return `block w-full rounded-md border bg-surface-card px-3 py-2 text-sm text-ink focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:bg-surface disabled:text-ink-muted read-only:bg-surface min-h-[44px] ${
    hasError ? errorStyle : focusStyle
  } ${extra}`.trim();
}

export function FieldError({ id, error }: { id: string; error?: string | null }) {
  if (!error) return null;
  return (
    <p id={id} className="mt-1 text-xs font-medium text-danger">
      {error}
    </p>
  );
}

export function buildFieldDescribedBy(
  baseId: string,
  hasHelp: boolean,
  hasError: boolean,
): string | undefined {
  const ids: string[] = [];
  if (hasHelp) ids.push(`${baseId}-help`);
  if (hasError) ids.push(`${baseId}-error`);
  return ids.length > 0 ? ids.join(' ') : undefined;
}

export interface FormFieldControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
}

export function FormField({
  id,
  label,
  required = false,
  error,
  helperText,
  rightAction,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string | null;
  helperText?: string;
  rightAction?: React.ReactNode;
  children: (props: FormFieldControlProps) => React.ReactNode;
}) {
  const hasError = Boolean(error);
  const describedBy = buildFieldDescribedBy(id, Boolean(helperText), hasError);

  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label}
          {required && (
            <span className="ml-0.5 text-red-600" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {rightAction}
      </div>
      <div className="mt-1">
        {children({
          id,
          'aria-invalid': hasError,
          ...(describedBy ? { 'aria-describedby': describedBy } : {}),
        })}
      </div>
      {helperText && (
        <p id={`${id}-help`} className="mt-1 text-[11px] text-ink-muted">
          {helperText}
        </p>
      )}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}
