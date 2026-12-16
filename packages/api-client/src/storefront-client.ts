import type {
  BrandResponse,
  CategoryResponse,
  CustomerEnquiryCreate,
  CustomerEnquiryResponse,
  GuestProfileDto,
  GuestProfileUpdate,
  GuestQuotationDetail,
  GuestQuotationListResponse,
  PublicProductDto,
  PublicProductListResponse,
  PublicProductQuery,
  PublicRecommendationListResponse,
  PublicShopListResponse,
  PublicShopProfile,
} from '@palnadu/contracts';
import { buildQuery, type RequestExecutor } from '@palnadu/api-client/request';
import {
  getGuestQuotationReq,
  listGuestQuotationsReq,
  updateGuestProfileReq,
  updateGuestQuotationEmailReq,
} from '@palnadu/api-client/guest-client';
export type { RequestExecutor } from '@palnadu/api-client/request';

function cacheScope(shopSlug?: string): string {
  return shopSlug?.trim().toLowerCase() || 'default';
}

export class StorefrontClient {
  private categoriesCache = new Map<string, { data: CategoryResponse[]; timestamp: number }>();
  private pendingCategories = new Map<string, Promise<CategoryResponse[]>>();
  private brandsCache = new Map<string, { data: BrandResponse[]; timestamp: number }>();
  private pendingBrands = new Map<string, Promise<BrandResponse[]>>();
  private productsCache = new Map<string, { data: PublicProductListResponse; timestamp: number }>();
  private pendingProducts = new Map<string, Promise<PublicProductListResponse>>();
  private productBySlugCache = new Map<string, { data: PublicProductDto; timestamp: number }>();
  private pendingProductBySlug = new Map<string, Promise<PublicProductDto>>();
  private readonly executor: RequestExecutor;
  private readonly defaultShopSlug?: string;

  constructor(executor: RequestExecutor, defaultShopSlug?: string) {
    this.executor = executor;
    this.defaultShopSlug = defaultShopSlug?.trim().toLowerCase() || undefined;
  }

  public forShop(shopSlug?: string): StorefrontClient {
    const normalized = shopSlug?.trim().toLowerCase() || undefined;
    if (normalized === this.defaultShopSlug) return this;
    return new StorefrontClient(this.executor, normalized);
  }

  public seedCatalogue(
    categories: CategoryResponse[],
    data: PublicProductListResponse,
    params: Partial<PublicProductQuery>,
  ): void {
    const merged = { ...params, shopSlug: params.shopSlug ?? this.defaultShopSlug };
    const timestamp = Date.now();
    this.categoriesCache.set(`${cacheScope(merged.shopSlug)}:`, { data: categories, timestamp });
    this.productsCache.set(buildQuery(merged) || '__all__', { data, timestamp });
  }

  public clearCache(): void {
    this.categoriesCache.clear();
    this.pendingCategories.clear();
    this.brandsCache.clear();
    this.pendingBrands.clear();
    this.productsCache.clear();
    this.pendingProducts.clear();
    this.productBySlugCache.clear();
    this.pendingProductBySlug.clear();
  }

  public getShop(shopSlug = this.defaultShopSlug): Promise<PublicShopProfile> {
    return this.executor.request<PublicShopProfile>(
      `/api/v1/public/shop${buildQuery({ shopSlug })}`,
    );
  }

  public listPublicShops(): Promise<PublicShopListResponse> {
    return this.executor.request<PublicShopListResponse>('/api/v1/public/shops');
  }

  public async listProducts(
    params?: Partial<PublicProductQuery>,
  ): Promise<PublicProductListResponse> {
    const merged = { ...params, shopSlug: params?.shopSlug ?? this.defaultShopSlug };
    const qs = buildQuery(merged as Record<string, unknown>);
    const key = qs || '__all__';
    const cached = this.productsCache.get(key);
    if (cached && Date.now() - cached.timestamp < 30_000) return cached.data;
    const pending = this.pendingProducts.get(key);
    if (pending) return pending;

    const promise = this.executor
      .request<PublicProductListResponse>(`/api/v1/public/products${qs}`)
      .then((data) => {
        this.productsCache.set(key, { data, timestamp: Date.now() });
        this.pendingProducts.delete(key);
        return data;
      })
      .catch((err) => {
        this.pendingProducts.delete(key);
        throw err;
      });
    this.pendingProducts.set(key, promise);
    return promise;
  }

  public async getProductBySlug(
    slug: string,
    shopSlug = this.defaultShopSlug,
  ): Promise<PublicProductDto> {
    const key = `${cacheScope(shopSlug)}:${slug.trim().toLowerCase()}`;
    const cached = this.productBySlugCache.get(key);
    if (cached && Date.now() - cached.timestamp < 30_000) return cached.data;
    const pending = this.pendingProductBySlug.get(key);
    if (pending) return pending;

    const qs = buildQuery({ shopSlug });
    const promise = this.executor
      .request<PublicProductDto>(`/api/v1/public/products/${encodeURIComponent(slug)}${qs}`)
      .then((data) => {
        this.productBySlugCache.set(key, { data, timestamp: Date.now() });
        this.pendingProductBySlug.delete(key);
        return data;
      })
      .catch((err) => {
        this.pendingProductBySlug.delete(key);
        throw err;
      });
    this.pendingProductBySlug.set(key, promise);
    return promise;
  }

  public async listCategories(
    q?: string,
    shopSlug = this.defaultShopSlug,
  ): Promise<CategoryResponse[]> {
    const key = `${cacheScope(shopSlug)}:${q?.trim() || ''}`;
    const cached = this.categoriesCache.get(key);
    if (cached && Date.now() - cached.timestamp < 60_000) return cached.data;
    const pending = this.pendingCategories.get(key);
    if (pending) return pending;

    const promise = this.executor
      .request<CategoryResponse[]>(`/api/v1/public/categories${buildQuery({ q, shopSlug })}`)
      .then((data) => {
        this.categoriesCache.set(key, { data, timestamp: Date.now() });
        this.pendingCategories.delete(key);
        return data;
      })
      .catch((err) => {
        this.pendingCategories.delete(key);
        throw err;
      });
    this.pendingCategories.set(key, promise);
    return promise;
  }

  public async listBrands(q?: string, shopSlug = this.defaultShopSlug): Promise<BrandResponse[]> {
    const key = `${cacheScope(shopSlug)}:${q?.trim() || ''}`;
    const cached = this.brandsCache.get(key);
    if (cached && Date.now() - cached.timestamp < 60_000) return cached.data;
    const pending = this.pendingBrands.get(key);
    if (pending) return pending;

    const promise = this.executor
      .request<BrandResponse[]>(`/api/v1/public/brands${buildQuery({ q, shopSlug })}`)
      .then((data) => {
        this.brandsCache.set(key, { data, timestamp: Date.now() });
        this.pendingBrands.delete(key);
        return data;
      })
      .catch((err) => {
        this.pendingBrands.delete(key);
        throw err;
      });
    this.pendingBrands.set(key, promise);
    return promise;
  }

  public getRecommendations(
    productId: string,
    shopSlug = this.defaultShopSlug,
  ): Promise<PublicRecommendationListResponse> {
    return this.executor.request<PublicRecommendationListResponse>(
      `/api/v1/public/products/${encodeURIComponent(productId)}/recommendations${buildQuery({ shopSlug })}`,
    );
  }

  public submitEnquiry(
    data: CustomerEnquiryCreate,
    shopSlug = this.defaultShopSlug,
  ): Promise<CustomerEnquiryResponse> {
    return this.executor.request<CustomerEnquiryResponse>(
      `/api/v1/public/enquiries${buildQuery({ shopSlug })}`,
      { method: 'POST', credentials: 'include', body: JSON.stringify(data) },
    );
  }

  public listGuestQuotations(shopSlug = this.defaultShopSlug): Promise<GuestQuotationListResponse> {
    return listGuestQuotationsReq(this.executor, shopSlug);
  }

  public getGuestQuotation(
    id: string,
    shopSlug = this.defaultShopSlug,
  ): Promise<GuestQuotationDetail> {
    return getGuestQuotationReq(this.executor, id, shopSlug);
  }

  public updateGuestProfile(
    data: GuestProfileUpdate,
    shopSlug = this.defaultShopSlug,
  ): Promise<GuestProfileDto> {
    return updateGuestProfileReq(this.executor, data, shopSlug);
  }

  public updateGuestQuotationEmail(
    quotationId: string,
    customerEmail: string | null,
    shopSlug = this.defaultShopSlug,
  ): Promise<GuestQuotationDetail> {
    return updateGuestQuotationEmailReq(this.executor, quotationId, customerEmail, shopSlug);
  }

  public getGuestQuotationPdfUrl(quotationId: string, shopSlug = this.defaultShopSlug): string {
    const base = (process.env.NEXT_PUBLIC_API_URL || '').replace(/\/+$/, '');
    return `${base}/api/v1/public/guest/quotations/${encodeURIComponent(quotationId)}/pdf${buildQuery({ shopSlug })}`;
  }
}
