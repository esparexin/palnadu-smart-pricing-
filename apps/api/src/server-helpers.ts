import { randomUUID } from 'node:crypto';
import {
  API_ERROR_CODES,
  buildApiErrorResponse,
  getDefaultErrorCodeForStatus,
  type ApiErrorDetails,
  type ApiFieldError,
} from '@palnadu/contracts';

export function getStatusCode(error: unknown): number | undefined {
  return typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof error.statusCode === 'number'
    ? error.statusCode
    : undefined;
}

export function isValidationError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'validation' in error &&
    error.validation !== undefined
  );
}

export function getErrorCode(error: unknown): string | undefined {
  return typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
    ? error.code
    : undefined;
}

function sanitizeFieldSegment(raw: string): string {
  const cleaned = raw.replace(/^\/+/, '').replace(/\//g, '.').trim();
  if (!cleaned) return 'form';
  return cleaned.slice(0, 120);
}

function sanitizeValidationMessage(raw: unknown): string {
  if (typeof raw !== 'string') return 'Invalid value';
  const cleaned = raw.replace(/[\r\n\t]+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, 300) : 'Invalid value';
}

export function extractSafeFieldErrors(error: unknown): ApiFieldError[] | undefined {
  if (typeof error !== 'object' || error === null || !('validation' in error)) {
    return undefined;
  }
  const validation = (error as { validation?: unknown }).validation;
  if (!Array.isArray(validation) || validation.length === 0) {
    return undefined;
  }

  const fields: ApiFieldError[] = [];
  for (const item of validation) {
    if (fields.length >= 50) break;
    if (typeof item !== 'object' || item === null) continue;
    const record = item as Record<string, unknown>;
    const instancePath = typeof record.instancePath === 'string' ? record.instancePath : '';
    const field = sanitizeFieldSegment(instancePath);
    const message = sanitizeValidationMessage(record.message);
    const code =
      typeof record.keyword === 'string' && record.keyword.trim()
        ? record.keyword.trim().slice(0, 80)
        : undefined;
    fields.push({ field, message, ...(code ? { code } : {}) });
  }

  return fields.length > 0 ? fields : undefined;
}

export function extractRetryAfterSeconds(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const record = error as Record<string, unknown>;
  if (typeof record.ttl === 'number' && Number.isFinite(record.ttl) && record.ttl >= 0) {
    return Math.ceil(record.ttl / 1000);
  }
  if (
    typeof record.retryAfterSeconds === 'number' &&
    Number.isFinite(record.retryAfterSeconds) &&
    record.retryAfterSeconds >= 0
  ) {
    return Math.ceil(record.retryAfterSeconds);
  }
  return undefined;
}

export function serverErrorResponse(
  code: string,
  message: string,
  requestId: string,
  details?: ApiErrorDetails,
) {
  return buildApiErrorResponse(code, message, requestId, details);
}

const SPECIFIC_4XX_CODES = new Set([404, 405, 408, 409, 422]);

const STATUS_MESSAGES: Readonly<Record<number, string>> = {
  404: 'Route not found',
  405: 'HTTP method not allowed',
  408: 'Request timed out',
  409: 'Request conflicts with current resource state',
  422: 'Request could not be processed due to invalid data',
  502: 'Upstream service error',
  503: 'Service is temporarily unavailable',
  504: 'Upstream service timed out',
};

export function resolveHttpErrorStatus(error: unknown, validationError: boolean): number {
  if (validationError) return 400;
  const status = getStatusCode(error);
  return status !== undefined && status >= 400 && status < 600 ? status : 500;
}

export function resolveHttpErrorCode(statusCode: number, validationError: boolean): string {
  if (validationError) return API_ERROR_CODES.VALIDATION_ERROR;
  if (statusCode >= 400 && statusCode < 500 && !SPECIFIC_4XX_CODES.has(statusCode)) {
    return API_ERROR_CODES.REQUEST_ERROR;
  }
  return getDefaultErrorCodeForStatus(statusCode);
}

export function resolveHttpErrorMessage(statusCode: number): string {
  if (statusCode in STATUS_MESSAGES) {
    return STATUS_MESSAGES[statusCode];
  }
  return statusCode < 500 ? 'Request could not be processed' : 'An internal error occurred';
}

export function getRequestId(request: {
  headers: Record<string, string | string[] | undefined>;
}): string {
  const suppliedId = request.headers['x-request-id'];
  return typeof suppliedId === 'string' && /^[A-Za-z0-9._:-]{1,128}$/.test(suppliedId)
    ? suppliedId
    : randomUUID();
}

export const LOGGER_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["x-api-key"]',
  'req.headers.authkey',
  'res.headers["set-cookie"]',
  '*.password',
  '*.currentPassword',
  '*.newPassword',
  '*.passwordHash',
  '*.secret',
  '*.authKey',
  '*.msg91AuthKey',
  '*.resendApiKey',
  '*.webhookSecret',
  '*.sessionSecret',
  '*.sessionToken',
  '*.resetToken',
  '*.verificationToken',
  '*.token',
] as const;
