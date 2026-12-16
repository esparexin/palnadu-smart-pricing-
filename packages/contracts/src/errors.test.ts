import { describe, expect, it } from 'vitest';
import {
  API_ERROR_CODES,
  ApiErrorResponseSchema,
  buildApiErrorResponse,
  getDefaultErrorCodeForStatus,
  HTTP_ERROR_STATUSES,
  toFieldErrorMap,
} from './index.js';

describe('shared error contracts', () => {
  it('validates backward-compatible error payloads with optional details', () => {
    const basic = buildApiErrorResponse(API_ERROR_CODES.NOT_FOUND, 'Route not found', 'req-1');
    expect(basic).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Route not found',
        requestId: 'req-1',
      },
    });
    expect(ApiErrorResponseSchema.parse(basic)).toEqual(basic);

    const detailed = buildApiErrorResponse(
      API_ERROR_CODES.VALIDATION_ERROR,
      'Request could not be processed',
      'req-2',
      {
        fieldErrors: [{ field: 'email', message: 'Invalid email address', code: 'invalid_format' }],
      },
    );
    expect(detailed.error.details?.fieldErrors).toHaveLength(1);
    expect(ApiErrorResponseSchema.parse(detailed)).toEqual(detailed);
  });

  it('omits empty details object when no fieldErrors or retryAfterSeconds exist', () => {
    const built = buildApiErrorResponse(API_ERROR_CODES.BAD_REQUEST, 'Bad request', 'req-3', {
      fieldErrors: [],
    });
    expect('details' in built.error).toBe(false);
  });

  it('maps HTTP statuses to canonical error codes', () => {
    for (const status of HTTP_ERROR_STATUSES) {
      expect(getDefaultErrorCodeForStatus(status)).toBeTruthy();
    }
    expect(getDefaultErrorCodeForStatus(405)).toBe(API_ERROR_CODES.METHOD_NOT_ALLOWED);
    expect(getDefaultErrorCodeForStatus(422)).toBe(API_ERROR_CODES.UNPROCESSABLE_ENTITY);
    expect(getDefaultErrorCodeForStatus(504)).toBe(API_ERROR_CODES.GATEWAY_TIMEOUT);
  });

  it('maps field errors keeping the first error per field', () => {
    expect(
      toFieldErrorMap([
        { field: 'email', message: 'Email is required' },
        { field: 'email', message: 'Invalid email' },
        { field: 'pin', message: 'PIN must be 6 digits' },
      ]),
    ).toEqual({
      email: 'Email is required',
      pin: 'PIN must be 6 digits',
    });
  });
});
