import type {
  AdminUser,
  AuthActionMessageResponse,
  ChangePasswordRequest,
  ChangePasswordResponse,
  ForgotPasswordRequest,
  LoginRequest,
  LogoutResponse,
  OwnerRegisterRequest,
  OwnerRegisterResponse,
  RequestPinResetOtp,
  ResetPasswordRequest,
  ResetPinWithOtp,
  SessionResponse,
  UpdateProfileRequest,
  VerifyEmailRequest,
  VerifyEmailResponse,
} from '@palnadu/contracts';
import { CatalogueClient } from '@palnadu/api-client/catalogue-client';
import { QuotationsClient } from '@palnadu/api-client/quotations-client';
import { SettingsClient } from '@palnadu/api-client/settings-client';
import { ShopsClient } from '@palnadu/api-client/shops-client';
import { MasterDataClient } from '@palnadu/api-client/master-data-client';
import { MediaClient } from '@palnadu/api-client/media-client';
import { WhatsAppClient } from '@palnadu/api-client/whatsapp-client';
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
  public readonly whatsapp: WhatsAppClient;

  constructor(options: ApiClientOptions = {}) {
    super(options);
    this.catalogue = new CatalogueClient(this);
    this.quotations = new QuotationsClient(this);
    this.settings = new SettingsClient(this);
    this.shops = new ShopsClient(this);
    this.masterData = new MasterDataClient(this);
    this.media = new MediaClient(this);
    this.whatsapp = new WhatsAppClient(this);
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

  public async updateProfile(data: UpdateProfileRequest): Promise<AdminUser> {
    return this.request<AdminUser>('/api/v1/admin/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  public async registerOwner(data: OwnerRegisterRequest): Promise<OwnerRegisterResponse> {
    return this.request<OwnerRegisterResponse>('/api/v1/owner/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async forgotPassword(data: ForgotPasswordRequest): Promise<AuthActionMessageResponse> {
    return this.request<AuthActionMessageResponse>('/api/v1/owner/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async resetPassword(data: ResetPasswordRequest): Promise<AuthActionMessageResponse> {
    return this.request<AuthActionMessageResponse>('/api/v1/owner/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async requestPinResetOtp(data: RequestPinResetOtp): Promise<AuthActionMessageResponse> {
    return this.request<AuthActionMessageResponse>('/api/v1/owner/auth/pin-reset/request-otp', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async resetPinWithOtp(data: ResetPinWithOtp): Promise<AuthActionMessageResponse> {
    return this.request<AuthActionMessageResponse>('/api/v1/owner/auth/pin-reset/confirm', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async verifyEmail(data: VerifyEmailRequest): Promise<VerifyEmailResponse> {
    return this.request<VerifyEmailResponse>('/api/v1/owner/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public async resendVerification(): Promise<AuthActionMessageResponse> {
    return this.request<AuthActionMessageResponse>('/api/v1/owner/auth/resend-verification', {
      method: 'POST',
    });
  }
}

export const apiClient = new ApiClient();
