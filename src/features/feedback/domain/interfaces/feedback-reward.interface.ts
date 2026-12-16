import { ContributorTier } from '../enums/contributor-tier.enum';
import { RewardGrantStatus } from '../enums/reward-grant-status.enum';

export interface FeedbackReward {
  grantStatus: RewardGrantStatus;
  xpAwarded: number;
  coinsAwarded: number;
  appliedMultiplier: number;
  previousTier: ContributorTier;
  currentTier: ContributorTier;
  tierUp: boolean;
  leveledUp: boolean;
  newLevel: number;
}
