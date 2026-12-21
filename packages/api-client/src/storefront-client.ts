import type {
  BrandResponse,
  CategoryResponse,
  CustomerEnquiryCreate,
  CustomerEnquiryResponse,
  GuestProfileDto,
  GuestProfileUpdate,
  GuestQuotationDetail,
  GuestQuotationListResponse,
  PublicCatalogueFacetsResponse,
  PublicFacetQuery,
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
import { fetchPublicEndpoint, TimedRequestCache } from '@palnadu/api-client/storefront-facets';
export type { RequestExecutor } from '@palnadu/api-client/request';

function cacheScope(shopSlug?: string): string {
  return shopSlug?.trim().toLowerCase() || 'default';
}

export class StorefrontClient {
  private categoriesCache = new TimedRequestCache<CategoryResponse[]>(60_000);
  private brandsCache = new TimedRequestCache<BrandResponse[]>(60_000);
  private productsCache = new TimedRequestCache<PublicProductListResponse>(30_000);
  private productBySlugCache = new TimedRequestCache<PublicProductDto>(30_000);
  private facetsCache = new TimedRequestCache<PublicCatalogueFacetsResponse>(30_000);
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
    this.categoriesCache.set(`${cacheScope(merged.shopSlug)}:`, categories);
    this.productsCache.set(buildQuery(merged) || '__all__', data);
  }

  public clearCache(): void {
    this.categoriesCache.clear();
    this.brandsCache.clear();
    this.productsCache.clear();
    this.productBySlugCache.clear();
    this.facetsCache.clear();
  }

  public getShop(shopSlug = this.defaultShopSlug): Promise<PublicShopProfile> {
    return this.executor.request<PublicShopProfile>(
      `/api/v1/public/shop${buildQuery({ shopSlug })}`,
    );
  }

  public listPublicShops(): Promise<PublicShopListResponse> {
    return this.executor.request<PublicShopListResponse>('/api/v1/public/shops');
  }

  public listProducts(params?: Partial<PublicProductQuery>): Promise<PublicProductListResponse> {
    const merged = { ...params, shopSlug: params?.shopSlug ?? this.defaultShopSlug };
    return fetchPublicEndpoint(
      this.executor,
      '/api/v1/public/products',
      merged,
      this.productsCache,
    );
  }

  public listFacets(params?: Partial<PublicFacetQuery>): Promise<PublicCatalogueFacetsResponse> {
    const merged = { ...params, shopSlug: params?.shopSlug ?? this.defaultShopSlug };
    return fetchPublicEndpoint(this.executor, '/api/v1/public/facets', merged, this.facetsCache);
  }

  public getProductBySlug(
    slug: string,
    shopSlug = this.defaultShopSlug,
  ): Promise<PublicProductDto> {
    const key = `${cacheScope(shopSlug)}:${slug.trim().toLowerCase()}`;
    return this.productBySlugCache.getOrFetch(key, () =>
      this.executor.request<PublicProductDto>(
        `/api/v1/public/products/${encodeURIComponent(slug)}${buildQuery({ shopSlug })}`,
      ),
    );
  }

  public listCategories(q?: string, shopSlug = this.defaultShopSlug): Promise<CategoryResponse[]> {
    const key = `${cacheScope(shopSlug)}:${q?.trim() || ''}`;
    return this.categoriesCache.getOrFetch(key, () =>
      this.executor.request<CategoryResponse[]>(
        `/api/v1/public/categories${buildQuery({ q, shopSlug })}`,
      ),
    );
  }

  public listBrands(q?: string, shopSlug = this.defaultShopSlug): Promise<BrandResponse[]> {
    const key = `${cacheScope(shopSlug)}:${q?.trim() || ''}`;
    return this.brandsCache.getOrFetch(key, () =>
      this.executor.request<BrandResponse[]>(`/api/v1/public/brands${buildQuery({ q, shopSlug })}`),
    );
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
