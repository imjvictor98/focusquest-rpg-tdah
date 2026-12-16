import { GetFeedbackOverviewUseCase } from '../../../../src/features/feedback/application/use-cases/get-feedback-overview.use-case';
import { SubmitFeedbackUseCase } from '../../../../src/features/feedback/application/use-cases/submit-feedback.use-case';

export interface FeedbackServerContainer {
  submitFeedbackUseCase: SubmitFeedbackUseCase;
  getFeedbackOverviewUseCase: GetFeedbackOverviewUseCase;
}
