import { FEEDBACK_RECENT_HISTORY_LIMIT } from '../../domain/constants/feedback-rules.constants';
import { FeedbackHistoryResponse } from '../../domain/interfaces/feedback-history-response.interface';
import { IFeedbackRepository } from '../../domain/interfaces/feedback-repository.interface';
import { IFeedbackRewardCalculator } from '../../domain/interfaces/feedback-reward-calculator.interface';

export class GetFeedbackOverviewUseCase {
  constructor(
    private readonly repository: IFeedbackRepository,
    private readonly rewardCalculator: IFeedbackRewardCalculator
  ) {}

  public async execute(userId: string): Promise<FeedbackHistoryResponse> {
    const [rawProgress, submissions] = await Promise.all([
      this.repository.getContributorProgress(userId),
      this.repository.listUserSubmissions(userId, FEEDBACK_RECENT_HISTORY_LIMIT),
    ]);

    const tierProgress = this.rewardCalculator.getNextTierProgress(rawProgress.approvedCount);

    return {
      progress: {
        ...rawProgress,
        nextTier: tierProgress.nextTier,
        approvedNeededForNextTier: tierProgress.approvedNeededForNextTier,
      },
      submissions,
    };
  }
}
