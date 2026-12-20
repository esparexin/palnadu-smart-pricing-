export interface RequestExecutor {
  request<T>(endpoint: string, init?: RequestInit): Promise<T>;
}

export interface PublicServerExecutorOptions {
  baseUrl?: string;
  cache?: RequestCache;
  revalidate?: number | false;
  tags?: string[];
  timeoutMs?: number;
  notFoundError?: () => Error;
  unavailableMessage?: string;
}

/** Creates a Next.js-compatible public SSR RequestExecutor with timeout and 404/error normalization. */
export function createPublicServerRequestExecutor(
  options: PublicServerExecutorOptions = {},
): RequestExecutor {
  const baseUrl = (
    options.baseUrl ||
    process.env.API_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://127.0.0.1:3001'
  ).replace(/\/$/, '');

  return {
    async request<T>(endpoint: string): Promise<T> {
      const response = await fetch(`${baseUrl}${endpoint}`, {
        ...(options.cache ? { cache: options.cache } : {}),
        ...(options.revalidate !== undefined || options.tags
          ? { next: { revalidate: options.revalidate, tags: options.tags } }
          : {}),
        credentials: 'omit',
        redirect: 'error',
        signal: AbortSignal.timeout(options.timeoutMs ?? 2000),
      } as RequestInit);
      if (response.status === 404 && options.notFoundError) {
        throw options.notFoundError();
      }
      if (!response.ok) {
        throw new Error(options.unavailableMessage ?? 'Public catalogue unavailable');
      }
      return response.json() as Promise<T>;
    },
  };
}

export function buildQuery(params?: Record<string, unknown>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}
