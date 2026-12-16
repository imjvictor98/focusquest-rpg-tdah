import { ContributorTier } from '../enums/contributor-tier.enum';

export interface NextTierProgress {
  nextTier: ContributorTier;
  approvedNeededForNextTier: number;
}
