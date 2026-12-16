import { FeedbackDraft } from './feedback-draft.interface';
import { FeedbackHistoryResponse } from './feedback-history-response.interface';
import { SubmitFeedbackResult } from './submit-feedback-result.interface';

export interface IFeedbackClientGateway {
  getOverview(): Promise<FeedbackHistoryResponse>;
  submitFeedback(draft: FeedbackDraft): Promise<SubmitFeedbackResult>;
}
