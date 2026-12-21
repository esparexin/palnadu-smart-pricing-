import type { CategoryResponse, PublicProductListResponse } from '@palnadu/contracts';

export const pageSize = 12;
export const DISCOVERY_NEWEST_LIMIT = 8;
export const DISCOVERY_RAIL_LIMIT = 6;
export const DISCOVERY_MAX_CATEGORY_RAILS = 2;

export interface InitialCatalogue {
  categories: CategoryResponse[];
  data: PublicProductListResponse;
}
