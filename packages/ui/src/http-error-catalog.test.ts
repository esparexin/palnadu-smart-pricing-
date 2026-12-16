import { describe, expect, it } from 'vitest';
import { HTTP_ERROR_STATUSES } from '@palnadu/contracts';
import {
  HTTP_ERROR_CATALOG,
  parseHttpErrorStatus,
  resolveHttpErrorMeta,
} from './http-error-catalog.js';

describe('http error catalog', () => {
  it('defines descriptors for all supported HTTP error statuses', () => {
    for (const status of HTTP_ERROR_STATUSES) {
      const entry = HTTP_ERROR_CATALOG[status];
      expect(entry.status).toBe(status);
      expect(entry.title).toBeTruthy();
      expect(entry.description).toBeTruthy();
      expect(entry.recoveryHint).toBeTruthy();
    }
  });

  it('parses valid HTTP error status strings and rejects invalid values', () => {
    expect(parseHttpErrorStatus('404')).toBe(404);
    expect(parseHttpErrorStatus('429')).toBe(429);
    expect(parseHttpErrorStatus('504')).toBe(504);
    expect(parseHttpErrorStatus('200')).toBeNull();
    expect(parseHttpErrorStatus('abc')).toBeNull();
  });

  it('resolves error objects including requestId, retryAfterSeconds, and network outages', () => {
    const rateLimited = resolveHttpErrorMeta({
      status: 429,
      code: 'RATE_LIMIT_EXCEEDED',
      requestId: 'req-429',
      retryAfterSeconds: 30,
    });
    expect(rateLimited.descriptor.status).toBe(429);
    expect(rateLimited.requestId).toBe('req-429');
    expect(rateLimited.retryAfterSeconds).toBe(30);

    const offline = resolveHttpErrorMeta({
      status: 0,
      code: 'OFFLINE_ERROR',
    });
    expect(offline.descriptor.status).toBe(503);
  });
});
