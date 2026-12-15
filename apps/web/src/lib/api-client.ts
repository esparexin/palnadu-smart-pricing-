import { ApiClient as SharedApiClient } from '@palnadu/api-client';
import { StorefrontClient } from '@palnadu/api-client/storefront-client';

export { ApiClientError, type ApiClientOptions } from '@palnadu/api-client';

export class ApiClient extends SharedApiClient {
  readonly storefront = new StorefrontClient(this);
}

export const apiClient = new ApiClient();
