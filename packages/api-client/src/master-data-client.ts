import type {
  AdminBrandCreate,
  AdminCategoryCreate,
  AdminCategoryUpdate,
  BrandResponse,
  CategoryAttributeDto,
  CategoryResponse,
  MasterAttributeCreate,
  MasterAttributeDto,
  MasterAttributeListResponse,
  MasterAttributeUpdate,
  MasterDataEntityType,
  MasterModelCreate,
  MasterModelDto,
  MasterModelListResponse,
  MasterModelUpdate,
  MasterUnitCreate,
  MasterUnitDto,
  MasterUnitListResponse,
  MasterUnitUpdate,
  PendingShareItemDto,
  SuperAdminReviewAction,
  SuperAdminReviewResult,
} from '@palnadu/contracts';
import type { ApiTransport } from '@palnadu/api-client/transport';
import { FormTemplatesClient } from '@palnadu/api-client/form-templates-client';

function toQuery(params?: Record<string, string | number | undefined>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') search.set(k, String(v));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

export class MasterDataClient {
  private readonly api: ApiTransport;
  public readonly templates: FormTemplatesClient;

  constructor(api: ApiTransport) {
    this.api = api;
    this.templates = new FormTemplatesClient(api);
  }

  public listUnits(params?: {
    q?: string;
    scope?: 'all' | 'global' | 'shop';
    limit?: number;
    offset?: number;
  }) {
    return this.api.request<MasterUnitListResponse>(
      `/api/v1/admin/master-data/units${toQuery(params)}`,
    );
  }

  public createUnit(data: MasterUnitCreate) {
    return this.api.request<MasterUnitDto>('/api/v1/admin/master-data/units', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public updateUnit(id: string, data: MasterUnitUpdate) {
    return this.api.request<MasterUnitDto>(`/api/v1/admin/master-data/units/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  public deleteUnit(id: string) {
    return this.api.request<{ success: true }>(`/api/v1/admin/master-data/units/${id}`, {
      method: 'DELETE',
    });
  }

  public listModels(params?: {
    q?: string;
    scope?: 'all' | 'global' | 'shop';
    brandId?: string;
    categoryId?: string;
    limit?: number;
    offset?: number;
  }) {
    return this.api.request<MasterModelListResponse>(
      `/api/v1/admin/master-data/models${toQuery(params)}`,
    );
  }

  public createModel(data: MasterModelCreate) {
    return this.api.request<MasterModelDto>('/api/v1/admin/master-data/models', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public updateModel(id: string, data: MasterModelUpdate) {
    return this.api.request<MasterModelDto>(`/api/v1/admin/master-data/models/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  public deleteModel(id: string) {
    return this.api.request<{ success: true }>(`/api/v1/admin/master-data/models/${id}`, {
      method: 'DELETE',
    });
  }

  public listAttributes(params?: {
    q?: string;
    scope?: 'all' | 'global' | 'shop';
    limit?: number;
    offset?: number;
  }) {
    return this.api.request<MasterAttributeListResponse>(
      `/api/v1/admin/master-data/attributes${toQuery(params)}`,
    );
  }

  public createAttribute(data: MasterAttributeCreate) {
    return this.api.request<MasterAttributeDto>('/api/v1/admin/master-data/attributes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public updateAttribute(id: string, data: MasterAttributeUpdate) {
    return this.api.request<MasterAttributeDto>(`/api/v1/admin/master-data/attributes/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  public deleteAttribute(id: string) {
    return this.api.request<{ success: true }>(`/api/v1/admin/master-data/attributes/${id}`, {
      method: 'DELETE',
    });
  }

  public getCategoryAttributes(categoryId: string) {
    return this.api.request<{ items: CategoryAttributeDto[] }>(
      `/api/v1/admin/master-data/categories/${categoryId}/attributes`,
    );
  }

  public setCategoryAttributes(
    categoryId: string,
    items: Array<{ attributeId: string; isRequired?: boolean; sortOrder?: number }>,
  ) {
    return this.api.request<{ items: CategoryAttributeDto[] }>(
      `/api/v1/admin/master-data/categories/${categoryId}/attributes`,
      { method: 'PUT', body: JSON.stringify({ items }) },
    );
  }

  public shareRecord(entityType: MasterDataEntityType, id: string) {
    return this.api.request<{ id: string; visibility: string }>(
      `/api/v1/admin/master-data/${entityType}/${id}/share`,
      { method: 'POST' },
    );
  }

  public listPendingShares() {
    return this.api.request<{ items: PendingShareItemDto[] }>(
      '/api/v1/admin/super-master-data/pending',
    );
  }

  public reviewPendingShare(
    entityType: MasterDataEntityType,
    id: string,
    action: SuperAdminReviewAction,
  ) {
    return this.api.request<SuperAdminReviewResult>(
      `/api/v1/admin/super-master-data/${entityType}/${id}/review`,
      { method: 'POST', body: JSON.stringify(action) },
    );
  }

  public createGlobalBrand(data: AdminBrandCreate) {
    return this.api.request<BrandResponse>('/api/v1/admin/super-master-data/brands', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public createGlobalCategory(data: AdminCategoryCreate) {
    return this.api.request<CategoryResponse>('/api/v1/admin/super-master-data/categories', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public updateGlobalCategory(id: string, data: AdminCategoryUpdate) {
    return this.api.request<CategoryResponse>(`/api/v1/admin/super-master-data/categories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  public deleteGlobalCategory(id: string) {
    return this.api.request<{ success: true }>(`/api/v1/admin/super-master-data/categories/${id}`, {
      method: 'DELETE',
    });
  }

  public setGlobalCategoryAttributes(
    categoryId: string,
    items: Array<{ attributeId: string; isRequired?: boolean; sortOrder?: number }>,
  ) {
    return this.api.request<{ items: CategoryAttributeDto[] }>(
      `/api/v1/admin/super-master-data/categories/${categoryId}/attributes`,
      { method: 'PUT', body: JSON.stringify({ items }) },
    );
  }

  public createGlobalUnit(data: MasterUnitCreate) {
    return this.api.request<MasterUnitDto>('/api/v1/admin/super-master-data/units', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public createGlobalModel(data: MasterModelCreate) {
    return this.api.request<MasterModelDto>('/api/v1/admin/super-master-data/models', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  public createGlobalAttribute(data: MasterAttributeCreate) {
    return this.api.request<MasterAttributeDto>('/api/v1/admin/super-master-data/attributes', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }
}
