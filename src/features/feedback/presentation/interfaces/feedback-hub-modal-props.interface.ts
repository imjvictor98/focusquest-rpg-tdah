import { ModerationRejectionReason } from '../../domain/enums/moderation-rejection-reason.enum';
import { ContributorProgress } from '../../domain/interfaces/contributor-progress.interface';
import { SubmitFeedbackResult } from '../../domain/interfaces/submit-feedback-result.interface';

export interface FeedbackHubModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBeforeSubmit: () => Promise<void>;
  onFeedbackApproved: (result: SubmitFeedbackResult) => void;
  onFeedbackRejected: (reason: ModerationRejectionReason) => void;
  onProgressLoaded?: (progress: ContributorProgress) => void;
}
