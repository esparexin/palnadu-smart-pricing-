import { API_ERROR_CODES, HTTP_ERROR_STATUSES, type HttpErrorStatus } from '@palnadu/contracts';

export interface HttpErrorDescriptor {
  status: HttpErrorStatus;
  code: string;
  eyebrow: string;
  title: string;
  description: string;
  recoveryHint: string;
  canRetry: boolean;
  primaryAction: 'retry' | 'login' | 'home';
}

export const HTTP_ERROR_CATALOG: Readonly<Record<HttpErrorStatus, HttpErrorDescriptor>> = {
  400: {
    status: 400,
    code: API_ERROR_CODES.BAD_REQUEST,
    eyebrow: '400 Bad Request',
    title: 'Invalid request',
    description:
      'The request could not be understood because required parameters were missing or malformed.',
    recoveryHint: 'Verify the submitted details or return to the previous page and try again.',
    canRetry: false,
    primaryAction: 'home',
  },
  401: {
    status: 401,
    code: API_ERROR_CODES.UNAUTHORIZED,
    eyebrow: '401 Unauthorized',
    title: 'Authentication required',
    description: 'Your session has expired or you are not signed in to access this workspace.',
    recoveryHint: 'Sign in again to continue where you left off.',
    canRetry: false,
    primaryAction: 'login',
  },
  403: {
    status: 403,
    code: API_ERROR_CODES.FORBIDDEN,
    eyebrow: '403 Forbidden',
    title: 'Access restricted',
    description: 'You do not have the required permissions to view or perform this action.',
    recoveryHint: 'Contact your shop owner or platform administrator if you need access.',
    canRetry: false,
    primaryAction: 'home',
  },
  404: {
    status: 404,
    code: API_ERROR_CODES.NOT_FOUND,
    eyebrow: '404 Not Found',
    title: 'Page not found',
    description: 'The requested page, product, or administrative resource could not be found.',
    recoveryHint: 'Check the URL or browse active pages from the main navigation.',
    canRetry: false,
    primaryAction: 'home',
  },
  405: {
    status: 405,
    code: API_ERROR_CODES.METHOD_NOT_ALLOWED,
    eyebrow: '405 Method Not Allowed',
    title: 'Unsupported action',
    description: 'The requested operation is not supported for this endpoint or resource.',
    recoveryHint: 'Return to the workspace and use the standard navigation controls.',
    canRetry: false,
    primaryAction: 'home',
  },
  408: {
    status: 408,
    code: API_ERROR_CODES.REQUEST_TIMEOUT,
    eyebrow: '408 Request Timeout',
    title: 'Request timed out',
    description:
      'The server took too long to respond, likely due to a slow or interrupted network.',
    recoveryHint: 'Check your connection and retry the request.',
    canRetry: true,
    primaryAction: 'retry',
  },
  409: {
    status: 409,
    code: API_ERROR_CODES.CONFLICT,
    eyebrow: '409 Conflict',
    title: 'State conflict detected',
    description:
      'This record was modified or already exists in a state that prevents the requested change.',
    recoveryHint: 'Refresh the latest data before submitting your changes again.',
    canRetry: true,
    primaryAction: 'retry',
  },
  422: {
    status: 422,
    code: API_ERROR_CODES.UNPROCESSABLE_ENTITY,
    eyebrow: '422 Unprocessable Content',
    title: 'Validation failed',
    description:
      'Some fields could not be processed because they violate business or format rules.',
    recoveryHint: 'Review highlighted fields and correct any invalid values.',
    canRetry: false,
    primaryAction: 'home',
  },
  429: {
    status: 429,
    code: API_ERROR_CODES.RATE_LIMIT_EXCEEDED,
    eyebrow: '429 Too Many Requests',
    title: 'Rate limit reached',
    description: 'Too many requests were sent in a short window. Access is temporarily throttled.',
    recoveryHint: 'Wait a moment before trying again.',
    canRetry: true,
    primaryAction: 'retry',
  },
  500: {
    status: 500,
    code: API_ERROR_CODES.INTERNAL_SERVER_ERROR,
    eyebrow: '500 Application Error',
    title: 'Something went wrong',
    description: 'An unexpected error occurred while processing this request.',
    recoveryHint: 'Try again, or return home if the issue persists.',
    canRetry: true,
    primaryAction: 'retry',
  },
  502: {
    status: 502,
    code: API_ERROR_CODES.BAD_GATEWAY,
    eyebrow: '502 Bad Gateway',
    title: 'Upstream service error',
    description: 'A downstream service returned an invalid or unexpected response.',
    recoveryHint: 'Wait a few seconds and retry the action.',
    canRetry: true,
    primaryAction: 'retry',
  },
  503: {
    status: 503,
    code: API_ERROR_CODES.SERVICE_UNAVAILABLE,
    eyebrow: '503 Service Unavailable',
    title: 'Service temporarily unavailable',
    description:
      'The application or database is temporarily unavailable or undergoing maintenance.',
    recoveryHint: 'Please try again shortly.',
    canRetry: true,
    primaryAction: 'retry',
  },
  504: {
    status: 504,
    code: API_ERROR_CODES.GATEWAY_TIMEOUT,
    eyebrow: '504 Gateway Timeout',
    title: 'Upstream timeout',
    description: 'An upstream service did not respond in time to complete this request.',
    recoveryHint: 'Retry your request in a moment.',
    canRetry: true,
    primaryAction: 'retry',
  },
};

export function parseHttpErrorStatus(raw: string | number): HttpErrorStatus | null {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isInteger(num)) return null;
  return (HTTP_ERROR_STATUSES as readonly number[]).includes(num) ? (num as HttpErrorStatus) : null;
}

export interface ResolvedErrorMeta {
  descriptor: HttpErrorDescriptor;
  requestId?: string;
  retryAfterSeconds?: number;
}

function stringProp(record: Record<string, unknown>, key: string): string | undefined {
  const val = record[key];
  return typeof val === 'string' && val.length > 0 ? val : undefined;
}

export function resolveHttpErrorMeta(errorOrStatus?: unknown): ResolvedErrorMeta {
  if (typeof errorOrStatus === 'number' || typeof errorOrStatus === 'string') {
    const parsed = parseHttpErrorStatus(errorOrStatus);
    return { descriptor: HTTP_ERROR_CATALOG[parsed ?? 500] };
  }
  if (typeof errorOrStatus !== 'object' || errorOrStatus === null) {
    return { descriptor: HTTP_ERROR_CATALOG[500] };
  }

  const record = errorOrStatus as Record<string, unknown>;
  const rawStatus = typeof record.status === 'number' ? record.status : undefined;
  const rawCode = stringProp(record, 'code');
  const requestId = stringProp(record, 'requestId') ?? stringProp(record, 'digest');
  const retryAfterSeconds =
    typeof record.retryAfterSeconds === 'number' ? record.retryAfterSeconds : undefined;

  const isNetworkOutage =
    rawCode === API_ERROR_CODES.NETWORK_ERROR || rawCode === API_ERROR_CODES.OFFLINE_ERROR;
  const parsed = isNetworkOutage
    ? 503
    : rawStatus !== undefined
      ? (parseHttpErrorStatus(rawStatus) ?? 500)
      : 500;
  return { descriptor: HTTP_ERROR_CATALOG[parsed], requestId, retryAfterSeconds };
}
