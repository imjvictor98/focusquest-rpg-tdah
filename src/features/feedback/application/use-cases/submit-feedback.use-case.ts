import {
  FEEDBACK_DESCRIPTION_MAX_LENGTH,
  FEEDBACK_DUPLICATE_LOOKBACK_LIMIT,
  FEEDBACK_TITLE_MAX_LENGTH,
  UNPERSISTED_SUBMISSION_ID,
} from '../../domain/constants/feedback-rules.constants';
import { IssueResolutionStatus } from '../../domain/enums/issue-resolution-status.enum';
import { ModerationRejectionReason } from '../../domain/enums/moderation-rejection-reason.enum';
import { ModerationSource } from '../../domain/enums/moderation-source.enum';
import { ModerationStatus } from '../../domain/enums/moderation-status.enum';
import { RewardGrantStatus } from '../../domain/enums/reward-grant-status.enum';
import { ContributorProgress } from '../../domain/interfaces/contributor-progress.interface';
import { IClock } from '../../domain/interfaces/clock.interface';
import { IContentHasher } from '../../domain/interfaces/content-hasher.interface';
import { FeedbackDraft } from '../../domain/interfaces/feedback-draft.interface';
import { FeedbackEntry } from '../../domain/interfaces/feedback-entry.interface';
import { IFeedbackRepository } from '../../domain/interfaces/feedback-repository.interface';
import { FeedbackReward } from '../../domain/interfaces/feedback-reward.interface';
import { IFeedbackRewardCalculator } from '../../domain/interfaces/feedback-reward-calculator.interface';
import { IIdGenerator } from '../../domain/interfaces/id-generator.interface';
import { ModerationContext } from '../../domain/interfaces/moderation-context.interface';
import { IModerationService } from '../../domain/interfaces/moderation-service.interface';
import { IPlayerRewardGateway } from '../../domain/interfaces/player-reward-gateway.interface';
import { SubmitFeedbackInput } from '../../domain/interfaces/submit-feedback-input.interface';
import { SubmitFeedbackResult } from '../../domain/interfaces/submit-feedback-result.interface';
import { buildCanonicalHashSource } from '../../infrastructure/moderation/text-normalizer.util';

export class SubmitFeedbackUseCase {
  constructor(
    private readonly moderationService: IModerationService,
    private readonly rewardCalculator: IFeedbackRewardCalculator,
    private readonly repository: IFeedbackRepository,
    private readonly playerRewardGateway: IPlayerRewardGateway,
    private readonly idGenerator: IIdGenerator,
    private readonly contentHasher: IContentHasher,
    private readonly clock: IClock
  ) {}

  public async execute(input: SubmitFeedbackInput): Promise<SubmitFeedbackResult> {
    const sanitizedDraft: FeedbackDraft = {
      category: input.draft.category,
      appArea: input.draft.appArea,
      title: input.draft.title.trim().slice(0, FEEDBACK_TITLE_MAX_LENGTH),
      description: input.draft.description.trim().slice(0, FEEDBACK_DESCRIPTION_MAX_LENGTH),
    };

    const canonicalSource = buildCanonicalHashSource(
      sanitizedDraft.title,
      sanitizedDraft.description
    );
    const contentHash = this.contentHasher.hash(canonicalSource);

    const [currentProgress, existingHashMatchCount, recentSubmissionTexts, lastSubmissionMs] =
      await Promise.all([
        this.repository.getContributorProgress(input.userId),
        this.repository.countMatchingContentHash(input.userId, contentHash),
        this.repository.listRecentSubmissionTexts(
          input.userId,
          FEEDBACK_DUPLICATE_LOOKBACK_LIMIT
        ),
        this.repository.getLastSubmissionTimestampMs(input.userId),
      ]);

    const nowDate = this.clock.now();
    const nowMs = nowDate.getTime();
    const nowIso = nowDate.toISOString();
    const todayUtc = this.clock.todayUtcDate();

    const secondsSinceLastSubmission =
      lastSubmissionMs > 0
        ? Math.max(0, (nowMs - lastSubmissionMs) / 1000)
        : Number.POSITIVE_INFINITY;

    const moderationContext: ModerationContext = {
      userId: input.userId,
      contentHash,
      existingHashMatchCount,
      recentSubmissionTexts,
      secondsSinceLastSubmission,
    };

    const moderation = this.moderationService.moderate(sanitizedDraft, moderationContext);

    if (moderation.status === ModerationStatus.APPROVED) {
      let reward = this.rewardCalculator.calculateReward(
        sanitizedDraft.category,
        currentProgress,
        todayUtc
      );

      if (
        reward.grantStatus === RewardGrantStatus.GRANTED &&
        (reward.xpAwarded > 0 || reward.coinsAwarded > 0)
      ) {
        const playerOutcome = await this.playerRewardGateway.grantReward(
          input.userId,
          reward.xpAwarded,
          reward.coinsAwarded
        );
        reward = {
          ...reward,
          leveledUp: playerOutcome.leveledUp,
          newLevel: playerOutcome.newLevel,
        };
      }

      const nextApprovedCount = currentProgress.approvedCount + 1;
      const nextTierProgress = this.rewardCalculator.getNextTierProgress(nextApprovedCount);
      const previousDayCount =
        currentProgress.dailyWindowDate === todayUtc ? currentProgress.dailyRewardedCount : 0;
      const nextDailyRewardedCount =
        reward.grantStatus === RewardGrantStatus.GRANTED
          ? previousDayCount + 1
          : previousDayCount;

      const updatedProgress: ContributorProgress = {
        userId: input.userId,
        approvedCount: nextApprovedCount,
        rejectedCount: currentProgress.rejectedCount,
        totalFeedbackXp: currentProgress.totalFeedbackXp + reward.xpAwarded,
        totalFeedbackCoins: currentProgress.totalFeedbackCoins + reward.coinsAwarded,
        contributorTier: reward.currentTier,
        dailyRewardedCount: nextDailyRewardedCount,
        dailyWindowDate: todayUtc,
        dailyRewardCap: currentProgress.dailyRewardCap,
        lastSubmissionAt: nowIso,
        nextTier: nextTierProgress.nextTier,
        approvedNeededForNextTier: nextTierProgress.approvedNeededForNextTier,
      };

      const entry: FeedbackEntry = {
        id: this.idGenerator.generate(),
        userId: input.userId,
        category: sanitizedDraft.category,
        appArea: sanitizedDraft.appArea,
        title: sanitizedDraft.title,
        description: sanitizedDraft.description,
        contentHash,
        moderationStatus: ModerationStatus.APPROVED,
        rejectionReason: ModerationRejectionReason.NONE,
        moderationScore: moderation.score,
        moderationSource: ModerationSource.HEURISTIC,
        issueResolutionStatus: IssueResolutionStatus.OPEN,
        rewardGrantStatus: reward.grantStatus,
        xpAwarded: reward.xpAwarded,
        coinsAwarded: reward.coinsAwarded,
        appliedTier: reward.currentTier,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      await this.repository.saveSubmissionWithLogs(entry, moderation.traces);
      await this.repository.upsertContributorProgress(updatedProgress);

      return {
        submission: entry,
        moderation,
        reward,
        progress: updatedProgress,
      };
    }

    const reward: FeedbackReward = {
      grantStatus: RewardGrantStatus.NONE,
      xpAwarded: 0,
      coinsAwarded: 0,
      appliedMultiplier: 1.0,
      previousTier: currentProgress.contributorTier,
      currentTier: currentProgress.contributorTier,
      tierUp: false,
      leveledUp: false,
      newLevel: 0,
    };

    const isTransientRejection =
      moderation.rejectionReason === ModerationRejectionReason.RATE_LIMITED ||
      moderation.rejectionReason === ModerationRejectionReason.CATEGORY_UNSELECTED;

    const updatedProgress: ContributorProgress = isTransientRejection
      ? currentProgress
      : {
          ...currentProgress,
          rejectedCount: currentProgress.rejectedCount + 1,
          lastSubmissionAt: nowIso,
        };

    const entry: FeedbackEntry = {
      id: isTransientRejection ? UNPERSISTED_SUBMISSION_ID : this.idGenerator.generate(),
      userId: input.userId,
      category: sanitizedDraft.category,
      appArea: sanitizedDraft.appArea,
      title: sanitizedDraft.title,
      description: sanitizedDraft.description,
      contentHash,
      moderationStatus: ModerationStatus.REJECTED,
      rejectionReason: moderation.rejectionReason,
      moderationScore: moderation.score,
      moderationSource: ModerationSource.HEURISTIC,
      issueResolutionStatus: IssueResolutionStatus.WONT_FIX,
      rewardGrantStatus: RewardGrantStatus.NONE,
      xpAwarded: 0,
      coinsAwarded: 0,
      appliedTier: currentProgress.contributorTier,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (!isTransientRejection) {
      await this.repository.saveSubmissionWithLogs(entry, moderation.traces);
      await this.repository.upsertContributorProgress(updatedProgress);
    }

    return {
      submission: entry,
      moderation,
      reward,
      progress: updatedProgress,
    };
  }
}
