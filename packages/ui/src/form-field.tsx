import React from 'react';

export function fieldInputClass(
  hasError: boolean,
  accent: 'emerald' | 'blue' = 'emerald',
  extra = '',
): string {
  const focusStyle =
    accent === 'blue'
      ? 'border-slate-300 focus:border-blue-600 focus:ring-blue-600'
      : 'border-slate-300 focus:border-emerald-600 focus:ring-emerald-600';
  const errorStyle = 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-600';

  return `block w-full rounded-lg border px-3 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 read-only:bg-slate-50 min-h-[44px] ${
    hasError ? errorStyle : focusStyle
  } ${extra}`.trim();
}

export function FieldError({ id, error }: { id: string; error?: string | null }) {
  if (!error) return null;
  return (
    <p id={id} className="mt-1 flex items-start gap-1.5 text-xs font-medium text-red-700">
      <svg
        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      <span>{error}</span>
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
        <label htmlFor={id} className="block text-sm font-medium text-slate-700">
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
        <p id={`${id}-help`} className="mt-1 text-[11px] text-slate-500">
          {helperText}
        </p>
      )}
      <FieldError id={`${id}-error`} error={error} />
    </div>
  );
}
