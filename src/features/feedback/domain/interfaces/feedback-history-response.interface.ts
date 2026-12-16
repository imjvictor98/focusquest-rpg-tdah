import { ContributorProgress } from './contributor-progress.interface';
import { FeedbackEntry } from './feedback-entry.interface';

export interface FeedbackHistoryResponse {
  progress: ContributorProgress;
  submissions: FeedbackEntry[];
}
