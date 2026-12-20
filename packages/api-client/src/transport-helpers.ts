import {
  API_ERROR_CODES,
  getDefaultErrorCodeForStatus,
  SHOP_ID_HEADER,
  toFieldErrorMap,
  type ApiErrorDetails,
  type ApiErrorResponse,
} from '@palnadu/contracts';

const TRANSIENT_RETRY_STATUSES = new Set([502, 503, 504]);

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly requestId?: string;
  public readonly details?: ApiErrorDetails;
  public readonly fieldErrors: Record<string, string>;
  public readonly retryAfterSeconds?: number;
  public readonly isNetworkError: boolean;
  public readonly isTimeout: boolean;

  constructor(
    status: number,
    message: string,
    code = 'API_ERROR',
    requestId?: string,
    details?: ApiErrorDetails,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
    this.details = details;
    this.fieldErrors = toFieldErrorMap(details?.fieldErrors);
    this.retryAfterSeconds = details?.retryAfterSeconds;
    this.isNetworkError =
      status === 0 ||
      code === API_ERROR_CODES.NETWORK_ERROR ||
      code === API_ERROR_CODES.OFFLINE_ERROR;
    this.isTimeout =
      status === 408 ||
      status === 504 ||
      code === API_ERROR_CODES.REQUEST_TIMEOUT ||
      code === API_ERROR_CODES.GATEWAY_TIMEOUT;
  }
}

export function buildHeaders(
  init?: RequestInit,
  endpoint?: string,
  activeShopId?: string | null,
): Headers {
  const headers = new Headers(init?.headers);
  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json');
  }
  const isFormData = typeof FormData !== 'undefined' && init?.body instanceof FormData;
  if (init?.body && !headers.has('Content-Type') && !isFormData) {
    headers.set('Content-Type', 'application/json');
  }
  if (activeShopId && endpoint?.startsWith('/api/v1/admin') && !headers.has(SHOP_ID_HEADER)) {
    headers.set(SHOP_ID_HEADER, activeShopId);
  }
  return headers;
}

export async function parseResponsePayload(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }
  const contentType = response.headers?.get?.('content-type') ?? '';
  if (response.ok && (contentType.includes('text/') || contentType.includes('csv'))) {
    try {
      return await response.text();
    } catch {
      return '';
    }
  }
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function parseRetryAfterHeader(response: Response): number | undefined {
  const raw = response.headers?.get?.('Retry-After');
  if (!raw) return undefined;
  const numeric = Number(raw);
  return Number.isFinite(numeric) && numeric >= 0 ? Math.ceil(numeric) : undefined;
}

export function toApiClientError(response: Response, payload: unknown): ApiClientError {
  const errObj = (payload as ApiErrorResponse | null)?.error;
  const code = errObj?.code ?? getDefaultErrorCodeForStatus(response.status);
  const message = errObj?.message ?? `Request failed with status code ${response.status}`;
  const retryAfterSeconds = errObj?.details?.retryAfterSeconds ?? parseRetryAfterHeader(response);
  const details: ApiErrorDetails | undefined =
    errObj?.details || retryAfterSeconds !== undefined
      ? {
          ...errObj?.details,
          ...(retryAfterSeconds !== undefined ? { retryAfterSeconds } : {}),
        }
      : undefined;
  return new ApiClientError(response.status, message, code, errObj?.requestId, details);
}

export function createTimeoutSignal(
  timeoutMs: number,
  externalSignal?: AbortSignal | null,
): { signal: AbortSignal; didTimeout: () => boolean; cleanup: () => void } {
  const controller = new AbortController();
  let timedOut = false;
  const onAbort = () => controller.abort();

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onAbort, { once: true });
    }
  }

  const timer =
    timeoutMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, timeoutMs)
      : null;

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup: () => {
      if (timer) clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onAbort);
    },
  };
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'name' in error &&
    (error as { name?: unknown }).name === 'AbortError'
  );
}

export function normalizeTransportError(error: unknown, timedOut: boolean): ApiClientError {
  if (error instanceof ApiClientError) return error;
  if (timedOut) {
    return new ApiClientError(
      408,
      'The request timed out. Please check your connection and try again.',
      API_ERROR_CODES.REQUEST_TIMEOUT,
    );
  }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return new ApiClientError(
      0,
      'You appear to be offline. Check your internet connection and try again.',
      API_ERROR_CODES.OFFLINE_ERROR,
    );
  }
  return new ApiClientError(
    0,
    'Unable to reach the server. Please check your network connection and try again.',
    API_ERROR_CODES.NETWORK_ERROR,
  );
}

export function canRetryRequest(
  method: string,
  error: ApiClientError,
  attempt: number,
  maxGetRetries: number,
  callerAborted: boolean,
): boolean {
  if (callerAborted || attempt >= maxGetRetries) return false;
  const upperMethod = method.toUpperCase();
  if (upperMethod !== 'GET' && upperMethod !== 'HEAD') return false;
  return error.isNetworkError || error.isTimeout || TRANSIENT_RETRY_STATUSES.has(error.status);
}

export function delay(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}
