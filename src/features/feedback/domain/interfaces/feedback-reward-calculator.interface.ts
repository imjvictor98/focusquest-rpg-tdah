import { ContributorTier } from '../enums/contributor-tier.enum';
import { FeedbackCategory } from '../enums/feedback-category.enum';
import { ContributorProgress } from './contributor-progress.interface';
import { FeedbackReward } from './feedback-reward.interface';
import { NextTierProgress } from './next-tier-progress.interface';
import { RewardPreview } from './reward-preview.interface';

export interface IFeedbackRewardCalculator {
  resolveTier(approvedCount: number): ContributorTier;
  getNextTierProgress(approvedCount: number): NextTierProgress;
  previewReward(category: FeedbackCategory, currentApprovedCount: number): RewardPreview;
  calculateReward(
    category: FeedbackCategory,
    currentProgress: ContributorProgress,
    currentUtcDate: string
  ): FeedbackReward;
}
