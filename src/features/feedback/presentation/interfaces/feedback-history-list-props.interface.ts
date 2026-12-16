import { FeedbackHistoryLoadState } from '../../domain/enums/feedback-history-load-state.enum';
import { FeedbackEntry } from '../../domain/interfaces/feedback-entry.interface';

export interface FeedbackHistoryListProps {
  submissions: FeedbackEntry[];
  loadState: FeedbackHistoryLoadState;
  errorMessage: string;
  onRetry: () => void;
  onGoToSubmit: () => void;
}
