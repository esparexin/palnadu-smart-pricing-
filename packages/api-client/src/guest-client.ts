import type {
  GuestProfileDto,
  GuestProfileUpdate,
  GuestQuotationDetail,
  GuestQuotationListResponse,
} from '@palnadu/contracts';
import { buildQuery, type RequestExecutor } from '@palnadu/api-client/request';

export function listGuestQuotationsReq(
  executor: RequestExecutor,
  shopSlug?: string,
): Promise<GuestQuotationListResponse> {
  return executor.request<GuestQuotationListResponse>(
    `/api/v1/public/guest/quotations${buildQuery({ shopSlug })}`,
    {
      credentials: 'include',
      cache: 'no-store',
    },
  );
}

export function getGuestQuotationReq(
  executor: RequestExecutor,
  id: string,
  shopSlug?: string,
): Promise<GuestQuotationDetail> {
  return executor.request<GuestQuotationDetail>(
    `/api/v1/public/guest/quotations/${encodeURIComponent(id)}${buildQuery({ shopSlug })}`,
    { credentials: 'include', cache: 'no-store' },
  );
}

export function updateGuestProfileReq(
  executor: RequestExecutor,
  data: GuestProfileUpdate,
  shopSlug?: string,
): Promise<GuestProfileDto> {
  return executor.request<GuestProfileDto>(
    `/api/v1/public/guest/profile${buildQuery({ shopSlug })}`,
    {
      method: 'PATCH',
      credentials: 'include',
      body: JSON.stringify(data),
    },
  );
}

export function updateGuestQuotationEmailReq(
  executor: RequestExecutor,
  quotationId: string,
  customerEmail: string | null,
  shopSlug?: string,
): Promise<GuestQuotationDetail> {
  return executor.request<GuestQuotationDetail>(
    `/api/v1/public/guest/quotations/${encodeURIComponent(quotationId)}/email${buildQuery({ shopSlug })}`,
    {
      method: 'PATCH',
      credentials: 'include',
      body: JSON.stringify({ customerEmail }),
    },
  );
}
