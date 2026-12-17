import { z } from 'zod';

export const HTTP_ERROR_STATUSES = [
  400, 401, 403, 404, 405, 408, 409, 422, 429, 500, 502, 503, 504,
] as const;

export type HttpErrorStatus = (typeof HTTP_ERROR_STATUSES)[number];

export const API_ERROR_CODES = {
  BAD_REQUEST: 'BAD_REQUEST',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNPROCESSABLE_ENTITY: 'UNPROCESSABLE_ENTITY',
  UNAUTHORIZED: 'UNAUTHORIZED',
  SESSION_EXPIRED: 'SESSION_EXPIRED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  ACCOUNT_LOCKED: 'ACCOUNT_LOCKED',
  ACCOUNT_SUSPENDED: 'ACCOUNT_SUSPENDED',
  FORBIDDEN: 'FORBIDDEN',
  CSRF_ERROR: 'CSRF_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  SHOP_NOT_FOUND: 'SHOP_NOT_FOUND',
  BRAND_NOT_FOUND: 'BRAND_NOT_FOUND',
  CATEGORY_NOT_FOUND: 'CATEGORY_NOT_FOUND',
  PRODUCT_NOT_FOUND: 'PRODUCT_NOT_FOUND',
  VARIANT_NOT_FOUND: 'VARIANT_NOT_FOUND',
  MODEL_NOT_FOUND: 'MODEL_NOT_FOUND',
  UNIT_NOT_FOUND: 'UNIT_NOT_FOUND',
  IMAGE_NOT_FOUND: 'IMAGE_NOT_FOUND',
  METHOD_NOT_ALLOWED: 'METHOD_NOT_ALLOWED',
  REQUEST_TIMEOUT: 'REQUEST_TIMEOUT',
  CONFLICT: 'CONFLICT',
  IDEMPOTENCY_CONFLICT: 'IDEMPOTENCY_CONFLICT',
  DUPLICATE_BRAND: 'DUPLICATE_BRAND',
  DUPLICATE_CATEGORY: 'DUPLICATE_CATEGORY',
  QUOTATION_CONFLICT: 'QUOTATION_CONFLICT',
  QUOTATION_NOT_ISSUED: 'QUOTATION_NOT_ISSUED',
  QUOTED_PRICE_IMMUTABLE: 'QUOTED_PRICE_IMMUTABLE',
  INVALID_QUOTATION_TRANSITION: 'INVALID_QUOTATION_TRANSITION',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  REQUEST_ERROR: 'REQUEST_ERROR',
  INTERNAL_SERVER_ERROR: 'INTERNAL_SERVER_ERROR',
  BAD_GATEWAY: 'BAD_GATEWAY',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  GATEWAY_TIMEOUT: 'GATEWAY_TIMEOUT',
  NETWORK_ERROR: 'NETWORK_ERROR',
  OFFLINE_ERROR: 'OFFLINE_ERROR',
  SHOP_CONTEXT_REQUIRED: 'SHOP_CONTEXT_REQUIRED',
  INVALID_SHOP_SLUG: 'INVALID_SHOP_SLUG',
  IMAGE_LIMIT_EXCEEDED: 'IMAGE_LIMIT_EXCEEDED',
  IMAGE_UPLOAD_ERROR: 'IMAGE_UPLOAD_ERROR',
  IMAGE_REPLACE_ERROR: 'IMAGE_REPLACE_ERROR',
  RECIPIENT_OPTED_OUT: 'RECIPIENT_OPTED_OUT',
  WHATSAPP_SEND_FAILED: 'WHATSAPP_SEND_FAILED',
} as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES] | (string & {});

export const ApiFieldErrorSchema = z
  .object({
    field: z.string().min(1).max(120),
    message: z.string().min(1).max(300),
    code: z.string().min(1).max(80).optional(),
  })
  .strict();

export const ApiErrorDetailsSchema = z
  .object({
    fieldErrors: z.array(ApiFieldErrorSchema).max(50).optional(),
    retryAfterSeconds: z.number().int().min(0).optional(),
  })
  .strict();

export const ApiErrorResponseSchema = z
  .object({
    error: z
      .object({
        code: z.string().min(1),
        message: z.string().min(1),
        requestId: z.string().min(1),
        details: ApiErrorDetailsSchema.optional(),
      })
      .strict(),
  })
  .strict();

export type ApiFieldError = z.infer<typeof ApiFieldErrorSchema>;
export type ApiErrorDetails = z.infer<typeof ApiErrorDetailsSchema>;
export type ApiErrorResponse = z.infer<typeof ApiErrorResponseSchema>;

const STATUS_TO_ERROR_CODE: Readonly<Record<number, string>> = {
  400: API_ERROR_CODES.BAD_REQUEST,
  401: API_ERROR_CODES.UNAUTHORIZED,
  403: API_ERROR_CODES.FORBIDDEN,
  404: API_ERROR_CODES.NOT_FOUND,
  405: API_ERROR_CODES.METHOD_NOT_ALLOWED,
  408: API_ERROR_CODES.REQUEST_TIMEOUT,
  409: API_ERROR_CODES.CONFLICT,
  422: API_ERROR_CODES.UNPROCESSABLE_ENTITY,
  429: API_ERROR_CODES.RATE_LIMIT_EXCEEDED,
  500: API_ERROR_CODES.INTERNAL_SERVER_ERROR,
  502: API_ERROR_CODES.BAD_GATEWAY,
  503: API_ERROR_CODES.SERVICE_UNAVAILABLE,
  504: API_ERROR_CODES.GATEWAY_TIMEOUT,
};

export function getDefaultErrorCodeForStatus(status: number): string {
  return (
    STATUS_TO_ERROR_CODE[status] ??
    (status >= 500 ? API_ERROR_CODES.INTERNAL_SERVER_ERROR : API_ERROR_CODES.REQUEST_ERROR)
  );
}

export function buildApiErrorResponse(
  code: string,
  message: string,
  requestId: string,
  details?: ApiErrorDetails,
): ApiErrorResponse {
  const cleanedDetails: ApiErrorDetails | undefined = details
    ? {
        ...(details.fieldErrors && details.fieldErrors.length > 0
          ? { fieldErrors: details.fieldErrors }
          : {}),
        ...(details.retryAfterSeconds !== undefined
          ? { retryAfterSeconds: details.retryAfterSeconds }
          : {}),
      }
    : undefined;

  const hasDetails =
    cleanedDetails !== undefined &&
    (cleanedDetails.fieldErrors !== undefined || cleanedDetails.retryAfterSeconds !== undefined);

  return ApiErrorResponseSchema.parse({
    error: {
      code,
      message,
      requestId,
      ...(hasDetails ? { details: cleanedDetails } : {}),
    },
  });
}

export function toFieldErrorMap(fieldErrors?: readonly ApiFieldError[]): Record<string, string> {
  if (!fieldErrors || fieldErrors.length === 0) {
    return {};
  }
  const map: Record<string, string> = {};
  for (const item of fieldErrors) {
    if (!(item.field in map)) {
      map[item.field] = item.message;
    }
  }
  return map;
}
