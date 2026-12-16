import { buildQuery, type RequestExecutor } from '@palnadu/api-client/request';
import type {
  AdminQuotationDetail,
  AdminQuotationItemsResolve,
  AdminQuotationListQuery,
  AdminQuotationListResponse,
  QuotationMetricsResponse,
  QuotationStatus,
} from '@palnadu/contracts';

export class QuotationsClient {
  private readonly executor: RequestExecutor;
  constructor(executor: RequestExecutor) {
    this.executor = executor;
  }

  public listQuotations(query?: AdminQuotationListQuery): Promise<AdminQuotationListResponse> {
    return this.executor.request<AdminQuotationListResponse>(
      `/api/v1/admin/quotations${buildQuery(query as Record<string, unknown>)}`,
    );
  }

  public getQuotationById(id: string): Promise<AdminQuotationDetail> {
    return this.executor.request<AdminQuotationDetail>(
      `/api/v1/admin/quotations/${encodeURIComponent(id)}`,
    );
  }

  public updateQuotationStatus(id: string, status: QuotationStatus): Promise<AdminQuotationDetail> {
    return this.executor.request<AdminQuotationDetail>(
      `/api/v1/admin/quotations/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
    );
  }

  public resolvePendingItems(
    id: string,
    data: AdminQuotationItemsResolve,
  ): Promise<AdminQuotationDetail> {
    return this.executor.request<AdminQuotationDetail>(
      `/api/v1/admin/quotations/${encodeURIComponent(id)}/items`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      },
    );
  }

  public getMetrics(): Promise<QuotationMetricsResponse> {
    return this.executor.request<QuotationMetricsResponse>('/api/v1/admin/quotations/metrics');
  }

  public retryDelivery(id: string): Promise<AdminQuotationDetail> {
    return this.executor.request<AdminQuotationDetail>(
      `/api/v1/admin/quotations/${encodeURIComponent(id)}/retry-delivery`,
      {
        method: 'POST',
      },
    );
  }
}
