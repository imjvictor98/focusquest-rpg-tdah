import { ContributorTier } from '../enums/contributor-tier.enum';

export interface ContributorTierDefinition {
  tier: ContributorTier;
  minApprovedCount: number;
  xpMultiplier: number;
}
