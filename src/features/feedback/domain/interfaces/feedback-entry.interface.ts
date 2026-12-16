import { ContributorTier } from '../enums/contributor-tier.enum';
import { FeedbackArea } from '../enums/feedback-area.enum';
import { FeedbackCategory } from '../enums/feedback-category.enum';
import { IssueResolutionStatus } from '../enums/issue-resolution-status.enum';
import { ModerationRejectionReason } from '../enums/moderation-rejection-reason.enum';
import { ModerationSource } from '../enums/moderation-source.enum';
import { ModerationStatus } from '../enums/moderation-status.enum';
import { RewardGrantStatus } from '../enums/reward-grant-status.enum';

export interface FeedbackEntry {
  id: string;
  userId: string;
  category: FeedbackCategory;
  appArea: FeedbackArea;
  title: string;
  description: string;
  contentHash: string;
  moderationStatus: ModerationStatus;
  rejectionReason: ModerationRejectionReason;
  moderationScore: number;
  moderationSource: ModerationSource;
  issueResolutionStatus: IssueResolutionStatus;
  rewardGrantStatus: RewardGrantStatus;
  xpAwarded: number;
  coinsAwarded: number;
  appliedTier: ContributorTier;
  createdAt: string;
  updatedAt: string;
}
