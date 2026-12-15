import { type RequestExecutor } from '@palnadu/api-client/request';
import type { CompanyProfile, UpdateCompanyProfile } from '@palnadu/contracts';

export class SettingsClient {
  private readonly executor: RequestExecutor;
  constructor(executor: RequestExecutor) {
    this.executor = executor;
  }

  public getCompanyProfile(): Promise<CompanyProfile> {
    return this.executor.request<CompanyProfile>('/api/v1/admin/settings/company');
  }

  public updateCompanyProfile(data: UpdateCompanyProfile): Promise<CompanyProfile> {
    return this.executor.request<CompanyProfile>('/api/v1/admin/settings/company', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }
}
