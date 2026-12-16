import { randomUUID } from 'node:crypto';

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

export function serverErrorResponse(code: string, message: string, requestId: string) {
  return { error: { code, message, requestId } };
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
