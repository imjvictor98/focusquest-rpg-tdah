import { FeedbackCategory } from '../enums/feedback-category.enum';

export interface CategoryRewardDefinition {
  category: FeedbackCategory;
  baseXp: number;
  baseCoins: number;
}
