import { GetFeedbackOverviewUseCase } from '../../../../src/features/feedback/application/use-cases/get-feedback-overview.use-case';
import { SubmitFeedbackUseCase } from '../../../../src/features/feedback/application/use-cases/submit-feedback.use-case';
import { CompositeModerationService } from '../../../../src/features/feedback/infrastructure/moderation/composite-moderation.service';
import { AntiAbuseGuardRule } from '../../../../src/features/feedback/infrastructure/moderation/rules/anti-abuse-guard.rule';
import { AppRelevanceRule } from '../../../../src/features/feedback/infrastructure/moderation/rules/app-relevance.rule';
import { CategoryAndAreaRule } from '../../../../src/features/feedback/infrastructure/moderation/rules/category-and-area.rule';
import { ContentQualityRule } from '../../../../src/features/feedback/infrastructure/moderation/rules/content-quality.rule';
import { ProfanityAndAbuseRule } from '../../../../src/features/feedback/infrastructure/moderation/rules/profanity-abuse.rule';
import { ProgressiveFeedbackRewardCalculator } from '../../../../src/features/feedback/infrastructure/rewards/progressive-feedback-reward.calculator';
import { SqlClient } from '../../_lib/db';
import { CryptoIdGenerator } from '../adapters/crypto-id.generator';
import { Sha256ContentHasher } from '../adapters/sha256-content.hasher';
import { SystemClock } from '../adapters/system.clock';
import { NeonPlayerRewardGateway } from '../gateways/neon-player-reward.gateway';
import { FeedbackServerContainer } from '../interfaces/feedback-server-container.interface';
import { NeonFeedbackRepository } from '../repositories/neon-feedback.repository';

export function createFeedbackServerContainer(sql: SqlClient): FeedbackServerContainer {
  const idGenerator = new CryptoIdGenerator();
  const contentHasher = new Sha256ContentHasher();
  const clock = new SystemClock();
  const rewardCalculator = new ProgressiveFeedbackRewardCalculator();

  const moderationService = new CompositeModerationService([
    new CategoryAndAreaRule(),
    new ContentQualityRule(),
    new ProfanityAndAbuseRule(),
    new AppRelevanceRule(),
    new AntiAbuseGuardRule(),
  ]);

  const repository = new NeonFeedbackRepository(sql, rewardCalculator, idGenerator);
  const playerRewardGateway = new NeonPlayerRewardGateway(sql);

  const submitFeedbackUseCase = new SubmitFeedbackUseCase(
    moderationService,
    rewardCalculator,
    repository,
    playerRewardGateway,
    idGenerator,
    contentHasher,
    clock
  );

  const getFeedbackOverviewUseCase = new GetFeedbackOverviewUseCase(
    repository,
    rewardCalculator
  );

  return {
    submitFeedbackUseCase,
    getFeedbackOverviewUseCase,
  };
}
