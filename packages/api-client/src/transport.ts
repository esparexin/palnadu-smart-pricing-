import {
  SHOP_ID_HEADER,
  type ApiErrorResponse,
  type HealthResponse,
  type ReadinessResponse,
} from '@palnadu/contracts';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly requestId?: string;

  constructor(status: number, message: string, code = 'API_ERROR', requestId?: string) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.requestId = requestId;
  }
}

export interface ApiClientOptions {
  baseUrl?: string;
}

function buildHeaders(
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

async function parseResponsePayload(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function handleError(response: Response, payload: unknown): never {
  const err = payload as ApiErrorResponse | null;
  const code = err?.error?.code ?? 'HTTP_ERROR';
  const message = err?.error?.message ?? `Request failed with status code ${response.status}`;
  const requestId = err?.error?.requestId;
  throw new ApiClientError(response.status, message, code, requestId);
}

export class ApiTransport {
  private readonly baseUrl: string;
  private activeShopId: string | null = null;
  protected readonly includeCredentials: boolean = false;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = options.baseUrl ?? (process.env.NEXT_PUBLIC_API_URL || '');
  }

  public setActiveShopId(shopId: string | null): void {
    this.activeShopId = shopId?.trim() || null;
  }

  public getActiveShopId(): string | null {
    return this.activeShopId;
  }

  public async request<T>(endpoint: string, init?: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = buildHeaders(init, endpoint, this.activeShopId);

    const response = await fetch(url, {
      ...(this.includeCredentials ? { credentials: 'include' as const } : {}),
      ...init,
      headers,
    });

    const payload = await parseResponsePayload(response);

    if (!response.ok) {
      handleError(response, payload);
    }

    return payload as T;
  }

  public async getHealth(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/api/v1/health');
  }

  public async getReadiness(): Promise<ReadinessResponse> {
    return this.request<ReadinessResponse>('/api/v1/ready');
  }
}
