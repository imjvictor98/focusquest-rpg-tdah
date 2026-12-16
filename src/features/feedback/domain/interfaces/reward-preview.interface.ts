import { ContributorTier } from '../enums/contributor-tier.enum';

export interface RewardPreview {
  xp: number;
  coins: number;
  multiplier: number;
  nextTier: ContributorTier;
}
