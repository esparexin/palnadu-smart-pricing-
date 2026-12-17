import type { HealthResponse, ReadinessResponse } from '@palnadu/contracts';
import {
  ApiClientError,
  buildHeaders,
  canRetryRequest,
  createTimeoutSignal,
  delay,
  isAbortError,
  normalizeTransportError,
  parseResponsePayload,
  toApiClientError,
} from '@palnadu/api-client/transport-helpers';

export { ApiClientError };

const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;
const DEFAULT_RETRY_BASE_DELAY_MS = 250;

export interface ApiClientOptions {
  baseUrl?: string;
  timeoutMs?: number;
  maxGetRetries?: number;
  retryBaseDelayMs?: number;
}

export type UnauthorizedHandler = (error: ApiClientError, endpoint: string) => void;

export class ApiTransport {
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly maxGetRetries: number;
  private readonly retryBaseDelayMs: number;
  private activeShopId: string | null = null;
  private unauthorizedHandler: UnauthorizedHandler | null = null;
  protected readonly includeCredentials: boolean = false;

  constructor(options: ApiClientOptions = {}) {
    this.baseUrl = options.baseUrl ?? (process.env.NEXT_PUBLIC_API_URL || '');
    this.timeoutMs = options.timeoutMs ?? DEFAULT_REQUEST_TIMEOUT_MS;
    this.maxGetRetries = options.maxGetRetries ?? 1;
    this.retryBaseDelayMs = options.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS;
  }

  public setActiveShopId(shopId: string | null): void {
    this.activeShopId = shopId?.trim() || null;
  }

  public getActiveShopId(): string | null {
    return this.activeShopId;
  }

  public setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
    this.unauthorizedHandler = handler;
  }

  private async executeOnce<T>(endpoint: string, init?: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers = buildHeaders(init, endpoint, this.activeShopId);
    const externalSignal = init?.signal;
    const timeout = createTimeoutSignal(this.timeoutMs, externalSignal);

    try {
      const response = await fetch(url, {
        ...(this.includeCredentials ? { credentials: 'include' as const } : {}),
        ...init,
        headers,
        signal: timeout.signal,
      });

      const payload = await parseResponsePayload(response);

      if (!response.ok) {
        const apiError = toApiClientError(response, payload);
        if (response.status === 401 && this.unauthorizedHandler) {
          this.unauthorizedHandler(apiError, endpoint);
        }
        throw apiError;
      }

      return payload as T;
    } catch (error: unknown) {
      if (isAbortError(error) && externalSignal?.aborted && !timeout.didTimeout()) {
        throw error;
      }
      throw normalizeTransportError(error, timeout.didTimeout());
    } finally {
      timeout.cleanup();
    }
  }

  public async request<T>(endpoint: string, init?: RequestInit): Promise<T> {
    const method = init?.method ?? 'GET';
    let attempt = 0;

    while (true) {
      try {
        return await this.executeOnce<T>(endpoint, init);
      } catch (error: unknown) {
        if (isAbortError(error) && init?.signal?.aborted) {
          throw error;
        }
        const apiError =
          error instanceof ApiClientError ? error : normalizeTransportError(error, false);
        if (
          !canRetryRequest(
            method,
            apiError,
            attempt,
            this.maxGetRetries,
            Boolean(init?.signal?.aborted),
          )
        ) {
          throw apiError;
        }
        attempt += 1;
        await delay(this.retryBaseDelayMs * attempt);
      }
    }
  }

  public async getHealth(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/api/v1/health');
  }

  public async getReadiness(): Promise<ReadinessResponse> {
    return this.request<ReadinessResponse>('/api/v1/ready');
  }
}
