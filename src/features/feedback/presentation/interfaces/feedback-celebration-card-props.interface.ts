import { SubmitFeedbackResult } from '../../domain/interfaces/submit-feedback-result.interface';

export interface FeedbackCelebrationCardProps {
  result: SubmitFeedbackResult;
  onSendAnother: () => void;
  onCloseModal: () => void;
  onViewHistory: () => void;
}
