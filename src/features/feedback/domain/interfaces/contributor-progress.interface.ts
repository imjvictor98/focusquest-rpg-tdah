import { ContributorTier } from '../enums/contributor-tier.enum';

export interface ContributorProgress {
  userId: string;
  approvedCount: number;
  rejectedCount: number;
  totalFeedbackXp: number;
  totalFeedbackCoins: number;
  contributorTier: ContributorTier;
  dailyRewardedCount: number;
  dailyWindowDate: string;
  dailyRewardCap: number;
  lastSubmissionAt: string;
  nextTier: ContributorTier;
  approvedNeededForNextTier: number;
}
