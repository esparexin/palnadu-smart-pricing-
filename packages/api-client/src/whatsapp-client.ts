import { buildQuery, type RequestExecutor } from '@palnadu/api-client/request';
import type {
  SendWhatsAppMessageRequest,
  UpdateWhatsAppConfigRequest,
  WhatsAppConfig,
  WhatsAppMessageListItem,
  WhatsAppOptOutListItem,
} from '@palnadu/contracts';

export class WhatsAppClient {
  private readonly executor: RequestExecutor;

  constructor(executor: RequestExecutor) {
    this.executor = executor;
  }

  public getConfig(): Promise<WhatsAppConfig> {
    return this.executor.request<WhatsAppConfig>('/api/v1/admin/whatsapp/config');
  }

  public updateConfig(updates: UpdateWhatsAppConfigRequest): Promise<WhatsAppConfig> {
    return this.executor.request<WhatsAppConfig>('/api/v1/admin/whatsapp/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
  }

  public listMessages(params?: {
    limit?: number;
    offset?: number;
  }): Promise<WhatsAppMessageListItem[]> {
    const qs = buildQuery({
      limit: params?.limit || undefined,
      offset: params?.offset || undefined,
    });
    return this.executor.request<WhatsAppMessageListItem[]>(`/api/v1/admin/whatsapp/messages${qs}`);
  }

  public listOptOuts(): Promise<WhatsAppOptOutListItem[]> {
    return this.executor.request<WhatsAppOptOutListItem[]>('/api/v1/admin/whatsapp/opt-outs');
  }

  public sendMessage(
    request: SendWhatsAppMessageRequest,
  ): Promise<{ success: boolean; wamid: string; status: string }> {
    return this.executor.request('/api/v1/admin/whatsapp/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });
  }
}
