import {
  CATEGORY_REWARD_DEFINITIONS,
  CONTRIBUTOR_TIER_DEFINITIONS,
} from '../../domain/constants/feedback-rules.constants';
import { ContributorTier } from '../../domain/enums/contributor-tier.enum';
import { FeedbackCategory } from '../../domain/enums/feedback-category.enum';
import { RewardGrantStatus } from '../../domain/enums/reward-grant-status.enum';
import { ContributorProgress } from '../../domain/interfaces/contributor-progress.interface';
import { FeedbackReward } from '../../domain/interfaces/feedback-reward.interface';
import { IFeedbackRewardCalculator } from '../../domain/interfaces/feedback-reward-calculator.interface';
import { NextTierProgress } from '../../domain/interfaces/next-tier-progress.interface';
import { RewardPreview } from '../../domain/interfaces/reward-preview.interface';

export class ProgressiveFeedbackRewardCalculator implements IFeedbackRewardCalculator {
  public resolveTier(approvedCount: number): ContributorTier {
    let resolved = ContributorTier.NONE;
    for (const definition of CONTRIBUTOR_TIER_DEFINITIONS) {
      if (approvedCount >= definition.minApprovedCount) {
        resolved = definition.tier;
      }
    }
    return resolved;
  }

  public getTierMultiplier(tier: ContributorTier): number {
    const found = CONTRIBUTOR_TIER_DEFINITIONS.find((def) => def.tier === tier);
    return found ? found.xpMultiplier : 1.0;
  }

  public getNextTierProgress(approvedCount: number): NextTierProgress {
    for (const definition of CONTRIBUTOR_TIER_DEFINITIONS) {
      if (approvedCount < definition.minApprovedCount) {
        return {
          nextTier: definition.tier,
          approvedNeededForNextTier: definition.minApprovedCount - approvedCount,
        };
      }
    }

    return {
      nextTier: ContributorTier.COMMUNITY_LEGEND,
      approvedNeededForNextTier: 0,
    };
  }

  public previewReward(category: FeedbackCategory, currentApprovedCount: number): RewardPreview {
    const base = CATEGORY_REWARD_DEFINITIONS[category];
    const projectedTier = this.resolveTier(currentApprovedCount + 1);
    const multiplier = this.getTierMultiplier(projectedTier);

    return {
      xp: Math.round(base.baseXp * multiplier),
      coins: Math.round(base.baseCoins * multiplier),
      multiplier,
      nextTier: projectedTier,
    };
  }

  public calculateReward(
    category: FeedbackCategory,
    currentProgress: ContributorProgress,
    currentUtcDate: string
  ): FeedbackReward {
    const base = CATEGORY_REWARD_DEFINITIONS[category];
    const previousTier = currentProgress.contributorTier;
    const nextApprovedCount = currentProgress.approvedCount + 1;
    const currentTier = this.resolveTier(nextApprovedCount);
    const tierUp = currentTier !== previousTier;
    const appliedMultiplier = this.getTierMultiplier(currentTier);

    const effectiveDailyCount =
      currentProgress.dailyWindowDate === currentUtcDate
        ? currentProgress.dailyRewardedCount
        : 0;

    if (effectiveDailyCount >= currentProgress.dailyRewardCap) {
      return {
        grantStatus: RewardGrantStatus.DAILY_CAP_REACHED,
        xpAwarded: 0,
        coinsAwarded: 0,
        appliedMultiplier,
        previousTier,
        currentTier,
        tierUp,
        leveledUp: false,
        newLevel: 0,
      };
    }

    return {
      grantStatus: RewardGrantStatus.GRANTED,
      xpAwarded: Math.round(base.baseXp * appliedMultiplier),
      coinsAwarded: Math.round(base.baseCoins * appliedMultiplier),
      appliedMultiplier,
      previousTier,
      currentTier,
      tierUp,
      leveledUp: false,
      newLevel: 0,
    };
  }
}
