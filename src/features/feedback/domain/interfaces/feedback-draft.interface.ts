import { FeedbackArea } from '../enums/feedback-area.enum';
import { FeedbackCategory } from '../enums/feedback-category.enum';

export interface FeedbackDraft {
  category: FeedbackCategory;
  appArea: FeedbackArea;
  title: string;
  description: string;
}
