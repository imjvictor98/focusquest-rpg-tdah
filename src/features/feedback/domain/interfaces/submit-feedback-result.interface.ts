import { ContributorProgress } from './contributor-progress.interface';
import { FeedbackEntry } from './feedback-entry.interface';
import { FeedbackReward } from './feedback-reward.interface';
import { ModerationResult } from './moderation-result.interface';

export interface SubmitFeedbackResult {
  submission: FeedbackEntry;
  moderation: ModerationResult;
  reward: FeedbackReward;
  progress: ContributorProgress;
}
