import { buildQuery, type RequestExecutor } from '@palnadu/api-client/request';
import type {
  ExportProductsQuery,
  ImportBatchDetailResponse,
  ImportBatchResponse,
  ImportConfirmResponse,
  ImportPreviewRequest,
  ImportPreviewResponse,
} from '@palnadu/contracts';

export class ImportExportClient {
  private readonly executor: RequestExecutor;

  constructor(executor: RequestExecutor) {
    this.executor = executor;
  }

  public previewImport(payload: ImportPreviewRequest): Promise<ImportPreviewResponse> {
    return this.executor.request<ImportPreviewResponse>('/api/v1/admin/imports/preview', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  public confirmImport(batchId: string): Promise<ImportConfirmResponse> {
    return this.executor.request<ImportConfirmResponse>(
      `/api/v1/admin/imports/${batchId}/confirm`,
      { method: 'POST' },
    );
  }

  public listBatches(params?: { limit?: number; offset?: number }): Promise<ImportBatchResponse[]> {
    const qs = buildQuery({
      limit: params?.limit || undefined,
      offset: params?.offset || undefined,
    });
    return this.executor.request<ImportBatchResponse[]>(`/api/v1/admin/imports/batches${qs}`);
  }

  public getBatch(batchId: string): Promise<ImportBatchDetailResponse> {
    return this.executor.request<ImportBatchDetailResponse>(
      `/api/v1/admin/imports/batches/${batchId}`,
    );
  }

  public getTemplateUrl(): string {
    return '/api/v1/admin/imports/template';
  }

  public getErrorsExportUrl(batchId: string): string {
    return `/api/v1/admin/imports/batches/${batchId}/errors/export`;
  }

  public async exportProducts(options: ExportProductsQuery): Promise<string> {
    const res = await fetch('/api/v1/admin/exports/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });
    if (!res.ok) throw new Error(`Export failed with status ${res.status}`);
    return res.text();
  }
}
