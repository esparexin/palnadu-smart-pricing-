import type {
  AdminUser,
  ChangePasswordRequest,
  ChangePasswordResponse,
  LoginRequest,
  LogoutResponse,
  SessionResponse,
} from '@palnadu/contracts';
import { CatalogueClient } from '@palnadu/api-client/catalogue-client';
import { QuotationsClient } from '@palnadu/api-client/quotations-client';
import { SettingsClient } from '@palnadu/api-client/settings-client';
import { ShopsClient } from '@palnadu/api-client/shops-client';
import { MasterDataClient } from '@palnadu/api-client/master-data-client';
import { MediaClient } from '@palnadu/api-client/media-client';
import { InventoryClient } from '@palnadu/api-client/inventory-client';
import { WhatsAppClient } from '@palnadu/api-client/whatsapp-client';
import { IntegrationsClient } from '@palnadu/api-client/integrations-client';
import { ImportExportClient } from '@palnadu/api-client/import-export-client';

import { ApiTransport, type ApiClientOptions } from '@palnadu/api-client/transport';
export { ApiClientError, type ApiClientOptions } from '@palnadu/api-client/transport';

export class ApiClient extends ApiTransport {
  protected override readonly includeCredentials = true;
  public readonly imports = new ImportExportClient(this);
  public readonly catalogue: CatalogueClient;
  public readonly quotations: QuotationsClient;
  public readonly settings: SettingsClient;
  public readonly shops: ShopsClient;
  public readonly masterData: MasterDataClient;
  public readonly media: MediaClient;
  public readonly inventory: InventoryClient;
  public readonly whatsapp: WhatsAppClient;
  public readonly integrations: IntegrationsClient;

  constructor(options: ApiClientOptions = {}) {
    super(options);
    this.catalogue = new CatalogueClient(this);
    this.quotations = new QuotationsClient(this);
    this.settings = new SettingsClient(this);
    this.shops = new ShopsClient(this);
    this.masterData = new MasterDataClient(this);
    this.media = new MediaClient(this);
    this.inventory = new InventoryClient(this);
    this.whatsapp = new WhatsAppClient(this);
    this.integrations = new IntegrationsClient(this);
  }

  public async login(data: LoginRequest): Promise<SessionResponse> {
    return this.request<SessionResponse>('/api/v1/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async logout(): Promise<LogoutResponse> {
    return this.request<LogoutResponse>('/api/v1/admin/auth/logout', {
      method: 'POST',
    });
  }

  public async getMe(): Promise<AdminUser> {
    return this.request<AdminUser>('/api/v1/admin/auth/me');
  }

  public async changePassword(data: ChangePasswordRequest): Promise<ChangePasswordResponse> {
    return this.request<ChangePasswordResponse>('/api/v1/admin/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}

export const apiClient = new ApiClient();
