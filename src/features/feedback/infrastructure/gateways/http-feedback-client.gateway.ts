import { ApiError } from '../../../../services/api';
import { FeedbackDraft } from '../../domain/interfaces/feedback-draft.interface';
import { IFeedbackClientGateway } from '../../domain/interfaces/feedback-client-gateway.interface';
import { FeedbackHistoryResponse } from '../../domain/interfaces/feedback-history-response.interface';
import { SubmitFeedbackResult } from '../../domain/interfaces/submit-feedback-result.interface';

async function requestFeedbackApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers ?? {}),
    },
  });

  const rawText = await response.text();
  let parsed: Record<string, unknown> = {};
  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
  }

  if (!response.ok) {
    const message =
      typeof parsed.error === 'string'
        ? parsed.error
        : `Erro ao comunicar com o servidor (${response.status}).`;
    const code = typeof parsed.code === 'string' ? parsed.code : undefined;
    throw new ApiError(message, response.status, code);
  }

  return parsed as T;
}

export class HttpFeedbackClientGateway implements IFeedbackClientGateway {
  public async getOverview(): Promise<FeedbackHistoryResponse> {
    return requestFeedbackApi<FeedbackHistoryResponse>('/feedback/me');
  }

  public async submitFeedback(draft: FeedbackDraft): Promise<SubmitFeedbackResult> {
    return requestFeedbackApi<SubmitFeedbackResult>('/feedback', {
      method: 'POST',
      body: JSON.stringify(draft),
    });
  }
}
