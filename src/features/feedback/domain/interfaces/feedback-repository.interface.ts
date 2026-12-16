import { ContributorProgress } from './contributor-progress.interface';
import { FeedbackEntry } from './feedback-entry.interface';
import { ModerationRuleTrace } from './moderation-rule-trace.interface';

export interface IFeedbackRepository {
  getContributorProgress(userId: string): Promise<ContributorProgress>;
  listUserSubmissions(userId: string, limit: number): Promise<FeedbackEntry[]>;
  countMatchingContentHash(userId: string, contentHash: string): Promise<number>;
  listRecentSubmissionTexts(userId: string, limit: number): Promise<string[]>;
  getLastSubmissionTimestampMs(userId: string): Promise<number>;
  saveSubmissionWithLogs(entry: FeedbackEntry, traces: ModerationRuleTrace[]): Promise<void>;
  upsertContributorProgress(progress: ContributorProgress): Promise<void>;
}
