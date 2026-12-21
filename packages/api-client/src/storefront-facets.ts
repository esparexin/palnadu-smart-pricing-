import { buildQuery, type RequestExecutor } from '@palnadu/api-client/request';

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

export class TimedRequestCache<T> {
  private readonly cache = new Map<string, CacheEntry<T>>();
  private readonly pending = new Map<string, Promise<T>>();
  private readonly ttlMs: number;

  constructor(ttlMs = 30_000) {
    this.ttlMs = ttlMs;
  }

  public set(key: string, data: T): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  public clear(): void {
    this.cache.clear();
    this.pending.clear();
  }

  public getOrFetch(key: string, fetcher: () => Promise<T>): Promise<T> {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.ttlMs) return Promise.resolve(cached.data);
    const inflight = this.pending.get(key);
    if (inflight) return inflight;
    const promise = fetcher().then(
      (data) => {
        this.set(key, data);
        this.pending.delete(key);
        return data;
      },
      (err) => {
        this.pending.delete(key);
        throw err;
      },
    );
    this.pending.set(key, promise);
    return promise;
  }
}

export function fetchPublicEndpoint<T>(
  executor: RequestExecutor,
  path: string,
  params: Record<string, unknown>,
  cache: TimedRequestCache<T>,
): Promise<T> {
  const qs = buildQuery(params);
  return cache.getOrFetch(qs || '__all__', () => executor.request<T>(`${path}${qs}`));
}
