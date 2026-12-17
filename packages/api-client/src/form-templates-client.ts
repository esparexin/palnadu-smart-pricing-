import {
  FormTemplateDtoSchema,
  FormTemplateListResponseSchema,
  ResolvedProductFormSchema,
  SuccessResponseSchema,
  type FormTemplateCreate,
  type FormTemplateDto,
  type FormTemplateDuplicate,
  type FormTemplateListResponse,
  type FormTemplateUpdate,
  type ResolvedProductForm,
  type SuccessResponse,
} from '@palnadu/contracts';
import type { ApiTransport } from '@palnadu/api-client/transport';

function toQuery(params?: Record<string, string | number | undefined>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') search.set(k, String(v));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export class FormTemplatesClient {
  private readonly api: ApiTransport;

  constructor(api: ApiTransport) {
    this.api = api;
  }

  public async list(params?: {
    q?: string;
    scope?: 'all' | 'global' | 'shop';
    limit?: number;
    offset?: number;
  }): Promise<FormTemplateListResponse> {
    const raw = await this.api.request<unknown>(
      `/api/v1/admin/master-data/templates${toQuery(params)}`,
    );
    return FormTemplateListResponseSchema.parse(raw);
  }

  public async get(id: string): Promise<FormTemplateDto> {
    const raw = await this.api.request<unknown>(`/api/v1/admin/master-data/templates/${id}`);
    return FormTemplateDtoSchema.parse(raw);
  }

  public async create(data: FormTemplateCreate): Promise<FormTemplateDto> {
    const raw = await this.api.request<unknown>('/api/v1/admin/master-data/templates', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    return FormTemplateDtoSchema.parse(raw);
  }

  public async update(id: string, data: FormTemplateUpdate): Promise<FormTemplateDto> {
    const raw = await this.api.request<unknown>(`/api/v1/admin/master-data/templates/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    return FormTemplateDtoSchema.parse(raw);
  }

  public async delete(id: string): Promise<SuccessResponse> {
    const raw = await this.api.request<unknown>(`/api/v1/admin/master-data/templates/${id}`, {
      method: 'DELETE',
    });
    return SuccessResponseSchema.parse(raw);
  }

  public async duplicate(id: string, data: FormTemplateDuplicate = {}): Promise<FormTemplateDto> {
    const raw = await this.api.request<unknown>(
      `/api/v1/admin/master-data/templates/${id}/duplicate`,
      { method: 'POST', body: JSON.stringify(data) },
    );
    return FormTemplateDtoSchema.parse(raw);
  }

  public async assignCategories(id: string, categoryIds: string[]): Promise<FormTemplateDto> {
    const raw = await this.api.request<unknown>(
      `/api/v1/admin/master-data/templates/${id}/categories`,
      { method: 'PUT', body: JSON.stringify({ categoryIds }) },
    );
    return FormTemplateDtoSchema.parse(raw);
  }

  public async resolveProductForm(params: {
    categoryIds?: string[];
    templateId?: string | null;
  }): Promise<ResolvedProductForm> {
    const search = new URLSearchParams();
    if (params.categoryIds?.length) {
      search.set('categoryIds', params.categoryIds.join(','));
    }
    if (params.templateId) {
      search.set('templateId', params.templateId);
    }
    const qs = search.toString();
    const raw = await this.api.request<unknown>(
      `/api/v1/admin/master-data/product-form${qs ? `?${qs}` : ''}`,
    );
    return ResolvedProductFormSchema.parse(raw);
  }
}
