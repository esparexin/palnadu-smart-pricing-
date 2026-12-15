import type {
  GuestProfileDto,
  GuestProfileUpdate,
  GuestQuotationDetail,
  GuestQuotationListResponse,
} from '@palnadu/contracts';
import type { RequestExecutor } from '@palnadu/api-client/request';

export function listGuestQuotationsReq(
  executor: RequestExecutor,
): Promise<GuestQuotationListResponse> {
  return executor.request<GuestQuotationListResponse>('/api/v1/public/guest/quotations', {
    credentials: 'include',
    cache: 'no-store',
  });
}

export function getGuestQuotationReq(
  executor: RequestExecutor,
  id: string,
): Promise<GuestQuotationDetail> {
  return executor.request<GuestQuotationDetail>(
    `/api/v1/public/guest/quotations/${encodeURIComponent(id)}`,
    { credentials: 'include', cache: 'no-store' },
  );
}

export function updateGuestProfileReq(
  executor: RequestExecutor,
  data: GuestProfileUpdate,
): Promise<GuestProfileDto> {
  return executor.request<GuestProfileDto>('/api/v1/public/guest/profile', {
    method: 'PATCH',
    credentials: 'include',
    body: JSON.stringify(data),
  });
}

export function updateGuestQuotationEmailReq(
  executor: RequestExecutor,
  quotationId: string,
  customerEmail: string | null,
): Promise<GuestQuotationDetail> {
  return executor.request<GuestQuotationDetail>(
    `/api/v1/public/guest/quotations/${encodeURIComponent(quotationId)}/email`,
    {
      method: 'PATCH',
      credentials: 'include',
      body: JSON.stringify({ customerEmail }),
    },
  );
}
