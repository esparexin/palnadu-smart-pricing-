import { ApiTransport } from '@palnadu/api-client/transport';
import { StorefrontClient } from '@palnadu/api-client/storefront-client';
export { ApiClientError, type ApiClientOptions } from '@palnadu/api-client/transport';

export class ApiClient extends ApiTransport {
  readonly storefront = new StorefrontClient(this);
}

export const apiClient = new ApiClient();
