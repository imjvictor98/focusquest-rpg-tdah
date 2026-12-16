import { ModerationRejectionReason } from '../../domain/enums/moderation-rejection-reason.enum';
import { ContributorProgress } from '../../domain/interfaces/contributor-progress.interface';
import { IFeedbackClientGateway } from '../../domain/interfaces/feedback-client-gateway.interface';
import { SubmitFeedbackResult } from '../../domain/interfaces/submit-feedback-result.interface';

export interface UseFeedbackSystemOptions {
  isOpen: boolean;
  clientGateway: IFeedbackClientGateway;
  onBeforeSubmit: () => Promise<void>;
  onFeedbackApproved: (result: SubmitFeedbackResult) => void;
  onFeedbackRejected: (reason: ModerationRejectionReason) => void;
  onProgressLoaded?: (progress: ContributorProgress) => void;
}
