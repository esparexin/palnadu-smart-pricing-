import { type RequestExecutor } from '@palnadu/api-client/request';
import type {
  AdminShopCreate,
  AdminShopUpdate,
  ShopListResponse,
  ShopWithMembership,
} from '@palnadu/contracts';

export class ShopsClient {
  private readonly executor: RequestExecutor;
  constructor(executor: RequestExecutor) {
    this.executor = executor;
  }

  public list(): Promise<ShopListResponse> {
    return this.executor.request<ShopListResponse>('/api/v1/admin/shops');
  }

  public get(id: string): Promise<ShopWithMembership> {
    return this.executor.request<ShopWithMembership>(
      `/api/v1/admin/shops/${encodeURIComponent(id)}`,
    );
  }

  public create(data: AdminShopCreate): Promise<ShopWithMembership> {
    return this.executor.request<ShopWithMembership>('/api/v1/admin/shops', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public update(id: string, data: AdminShopUpdate): Promise<ShopWithMembership> {
    return this.executor.request<ShopWithMembership>(
      `/api/v1/admin/shops/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
    );
  }
}
