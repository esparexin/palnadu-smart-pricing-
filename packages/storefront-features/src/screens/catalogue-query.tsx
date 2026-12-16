import type { CategoryResponse, PublicProductListResponse } from '@palnadu/contracts';
export const pageSize = 12;
export interface InitialCatalogue {
  categories: CategoryResponse[];
  data: PublicProductListResponse;
}
