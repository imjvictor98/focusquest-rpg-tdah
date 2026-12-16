import { FeedbackDraft } from './feedback-draft.interface';

export interface SubmitFeedbackInput {
  userId: string;
  draft: FeedbackDraft;
}
