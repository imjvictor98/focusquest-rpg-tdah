import { ContributorTier } from '../enums/contributor-tier.enum';
import { FeedbackCategory } from '../enums/feedback-category.enum';
import { CategoryRewardDefinition } from '../interfaces/category-reward-definition.interface';
import { ContributorTierDefinition } from '../interfaces/contributor-tier-definition.interface';

export const FEEDBACK_TITLE_MIN_LENGTH = 6;
export const FEEDBACK_TITLE_MAX_LENGTH = 120;
export const FEEDBACK_DESCRIPTION_MIN_LENGTH = 20;
export const FEEDBACK_DESCRIPTION_MAX_LENGTH = 1500;
export const FEEDBACK_MIN_MEANINGFUL_WORDS = 5;

export const FEEDBACK_COOLDOWN_SECONDS = 45;
export const FEEDBACK_DAILY_REWARD_CAP = 5;
export const FEEDBACK_RECENT_HISTORY_LIMIT = 30;
export const FEEDBACK_DUPLICATE_LOOKBACK_LIMIT = 10;
export const FEEDBACK_DUPLICATE_SIMILARITY_THRESHOLD = 0.75;
export const FEEDBACK_RELEVANCE_PASS_THRESHOLD = 0.35;

export const UNSET_DATE_SENTINEL = 'UNSET';
export const UNPERSISTED_SUBMISSION_ID = 'UNPERSISTED';

export const CATEGORY_REWARD_DEFINITIONS: Record<FeedbackCategory, CategoryRewardDefinition> = {
  [FeedbackCategory.UNSELECTED]: {
    category: FeedbackCategory.UNSELECTED,
    baseXp: 0,
    baseCoins: 0,
  },
  [FeedbackCategory.BUG_REPORT]: {
    category: FeedbackCategory.BUG_REPORT,
    baseXp: 40,
    baseCoins: 15,
  },
  [FeedbackCategory.IMPROVEMENT]: {
    category: FeedbackCategory.IMPROVEMENT,
    baseXp: 30,
    baseCoins: 10,
  },
  [FeedbackCategory.UX_IDEA]: {
    category: FeedbackCategory.UX_IDEA,
    baseXp: 25,
    baseCoins: 8,
  },
};

export const CONTRIBUTOR_TIER_DEFINITIONS: ContributorTierDefinition[] = [
  {
    tier: ContributorTier.NONE,
    minApprovedCount: 0,
    xpMultiplier: 1.0,
  },
  {
    tier: ContributorTier.SCOUT,
    minApprovedCount: 1,
    xpMultiplier: 1.0,
  },
  {
    tier: ContributorTier.BUG_HUNTER,
    minApprovedCount: 3,
    xpMultiplier: 1.2,
  },
  {
    tier: ContributorTier.CODE_GUARDIAN,
    minApprovedCount: 6,
    xpMultiplier: 1.4,
  },
  {
    tier: ContributorTier.COMMUNITY_LEGEND,
    minApprovedCount: 12,
    xpMultiplier: 1.6,
  },
];
