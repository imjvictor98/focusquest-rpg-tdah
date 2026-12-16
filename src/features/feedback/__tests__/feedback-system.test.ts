import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { GetFeedbackOverviewUseCase } from '../application/use-cases/get-feedback-overview.use-case';
import { SubmitFeedbackUseCase } from '../application/use-cases/submit-feedback.use-case';
import {
  FEEDBACK_DAILY_REWARD_CAP,
  UNPERSISTED_SUBMISSION_ID,
  UNSET_DATE_SENTINEL,
} from '../domain/constants/feedback-rules.constants';
import { ContributorTier } from '../domain/enums/contributor-tier.enum';
import { FeedbackArea } from '../domain/enums/feedback-area.enum';
import { FeedbackCategory } from '../domain/enums/feedback-category.enum';
import { ModerationRejectionReason } from '../domain/enums/moderation-rejection-reason.enum';
import { ModerationStatus } from '../domain/enums/moderation-status.enum';
import { RewardGrantStatus } from '../domain/enums/reward-grant-status.enum';
import { IClock } from '../domain/interfaces/clock.interface';
import { IContentHasher } from '../domain/interfaces/content-hasher.interface';
import { ContributorProgress } from '../domain/interfaces/contributor-progress.interface';
import { FeedbackDraft } from '../domain/interfaces/feedback-draft.interface';
import { FeedbackEntry } from '../domain/interfaces/feedback-entry.interface';
import { IFeedbackRepository } from '../domain/interfaces/feedback-repository.interface';
import { IIdGenerator } from '../domain/interfaces/id-generator.interface';
import { ModerationContext } from '../domain/interfaces/moderation-context.interface';
import { ModerationRuleTrace } from '../domain/interfaces/moderation-rule-trace.interface';
import { IPlayerRewardGateway } from '../domain/interfaces/player-reward-gateway.interface';
import { PlayerRewardGrantOutcome } from '../domain/interfaces/player-reward-grant-outcome.interface';
import { CompositeModerationService } from '../infrastructure/moderation/composite-moderation.service';
import { AntiAbuseGuardRule } from '../infrastructure/moderation/rules/anti-abuse-guard.rule';
import { AppRelevanceRule } from '../infrastructure/moderation/rules/app-relevance.rule';
import { CategoryAndAreaRule } from '../infrastructure/moderation/rules/category-and-area.rule';
import { ContentQualityRule } from '../infrastructure/moderation/rules/content-quality.rule';
import { ProfanityAndAbuseRule } from '../infrastructure/moderation/rules/profanity-abuse.rule';
import { ProgressiveFeedbackRewardCalculator } from '../infrastructure/rewards/progressive-feedback-reward.calculator';

class InMemoryFeedbackRepository implements IFeedbackRepository {
  public submissions: FeedbackEntry[] = [];
  public logsBySubmission = new Map<string, ModerationRuleTrace[]>();
  public progressMap = new Map<string, ContributorProgress>();
  public lastTimestampOverrideMs = 0;

  private readonly rewardCalculator = new ProgressiveFeedbackRewardCalculator();

  public async getContributorProgress(userId: string): Promise<ContributorProgress> {
    const existing = this.progressMap.get(userId);
    if (existing) {
      return existing;
    }
    const nextTierProgress = this.rewardCalculator.getNextTierProgress(0);
    return {
      userId,
      approvedCount: 0,
      rejectedCount: 0,
      totalFeedbackXp: 0,
      totalFeedbackCoins: 0,
      contributorTier: ContributorTier.NONE,
      dailyRewardedCount: 0,
      dailyWindowDate: UNSET_DATE_SENTINEL,
      dailyRewardCap: FEEDBACK_DAILY_REWARD_CAP,
      lastSubmissionAt: UNSET_DATE_SENTINEL,
      nextTier: nextTierProgress.nextTier,
      approvedNeededForNextTier: nextTierProgress.approvedNeededForNextTier,
    };
  }

  public async listUserSubmissions(userId: string, limit: number): Promise<FeedbackEntry[]> {
    return this.submissions
      .filter((entry) => entry.userId === userId)
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit);
  }

  public async countMatchingContentHash(
    userId: string,
    contentHash: string
  ): Promise<number> {
    return this.submissions.filter(
      (entry) =>
        entry.userId === userId &&
        entry.contentHash === contentHash &&
        entry.moderationStatus === ModerationStatus.APPROVED
    ).length;
  }

  public async listRecentSubmissionTexts(userId: string, limit: number): Promise<string[]> {
    return this.submissions
      .filter(
        (entry) =>
          entry.userId === userId && entry.moderationStatus === ModerationStatus.APPROVED
      )
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
      .slice(0, limit)
      .map((entry) => `${entry.title} ${entry.description}`);
  }

  public async getLastSubmissionTimestampMs(userId: string): Promise<number> {
    if (this.lastTimestampOverrideMs > 0) {
      return this.lastTimestampOverrideMs;
    }
    const matching = this.submissions.filter(
      (entry) =>
        entry.userId === userId &&
        (entry.moderationStatus === ModerationStatus.APPROVED ||
          entry.rejectionReason === ModerationRejectionReason.PROFANITY ||
          entry.rejectionReason === ModerationRejectionReason.GIBBERISH ||
          entry.rejectionReason === ModerationRejectionReason.DUPLICATE)
    );
    if (matching.length === 0) return 0;
    return Math.max(...matching.map((entry) => Date.parse(entry.createdAt)));
  }

  public async saveSubmissionWithLogs(
    entry: FeedbackEntry,
    traces: ModerationRuleTrace[]
  ): Promise<void> {
    this.submissions.push(entry);
    this.logsBySubmission.set(entry.id, traces);
  }

  public async upsertContributorProgress(progress: ContributorProgress): Promise<void> {
    this.progressMap.set(progress.userId, progress);
  }
}

class FakePlayerRewardGateway implements IPlayerRewardGateway {
  public grantedCalls: Array<{ userId: string; xp: number; coins: number }> = [];
  public nextOutcome: PlayerRewardGrantOutcome = { leveledUp: false, newLevel: 0 };

  public async grantReward(
    userId: string,
    xpAwarded: number,
    coinsAwarded: number
  ): Promise<PlayerRewardGrantOutcome> {
    this.grantedCalls.push({ userId, xp: xpAwarded, coins: coinsAwarded });
    return this.nextOutcome;
  }
}

class SequentialIdGenerator implements IIdGenerator {
  private counter = 0;

  public generate(): string {
    this.counter += 1;
    return `id-${this.counter}`;
  }
}

class NodeSha256ContentHasher implements IContentHasher {
  public hash(normalizedText: string): string {
    return crypto.createHash('sha256').update(normalizedText).digest('hex');
  }
}

class FixedClock implements IClock {
  constructor(private currentMs: number) {}

  public advanceMs(deltaMs: number): void {
    this.currentMs += deltaMs;
  }

  public now(): Date {
    return new Date(this.currentMs);
  }

  public nowMs(): number {
    return this.currentMs;
  }

  public todayUtcDate(): string {
    return new Date(this.currentMs).toISOString().slice(0, 10);
  }
}

function createModerationService(): CompositeModerationService {
  return new CompositeModerationService([
    new CategoryAndAreaRule(),
    new ContentQualityRule(),
    new ProfanityAndAbuseRule(),
    new AppRelevanceRule(),
    new AntiAbuseGuardRule(),
  ]);
}

function createDefaultContext(overrides: Partial<ModerationContext> = {}): ModerationContext {
  return {
    userId: 'user-1',
    contentHash: 'hash-1',
    existingHashMatchCount: 0,
    recentSubmissionTexts: [],
    secondsSinceLastSubmission: Number.POSITIVE_INFINITY,
    ...overrides,
  };
}

test('approves valid PT-BR bug report and improvement suggestion', () => {
  const moderation = createModerationService();

  const bugResult = moderation.moderate(
    {
      category: FeedbackCategory.BUG_REPORT,
      appArea: FeedbackArea.BOSS_BATTLE,
      title: 'Botão de atacar Boss travou',
      description:
        'Cliquei no botão de atacar o Boss e o HP não diminuiu na tela de missões.',
    },
    createDefaultContext()
  );

  assert.equal(bugResult.status, ModerationStatus.APPROVED);
  assert.equal(bugResult.rejectionReason, ModerationRejectionReason.NONE);

  const improvementResult = moderation.moderate(
    {
      category: FeedbackCategory.IMPROVEMENT,
      appArea: FeedbackArea.TUNNEL_MODE,
      title: 'Melhoria no cronômetro do Modo Túnel',
      description:
        'Seria muito útil adicionar um atalho no teclado para pausar o foco sem sair da tela.',
    },
    createDefaultContext()
  );

  assert.equal(improvementResult.status, ModerationStatus.APPROVED);
  assert.equal(improvementResult.rejectionReason, ModerationRejectionReason.NONE);
});

test('rejects unselected category, short text, and gibberish smash', () => {
  const moderation = createModerationService();

  const unselected = moderation.moderate(
    {
      category: FeedbackCategory.UNSELECTED,
      appArea: FeedbackArea.QUEST_BOARD,
      title: 'Erro no botão de missão',
      description: 'Cliquei no botão de missão e a tela não atualizou o XP do jogador.',
    },
    createDefaultContext()
  );
  assert.equal(unselected.status, ModerationStatus.REJECTED);
  assert.equal(unselected.rejectionReason, ModerationRejectionReason.CATEGORY_UNSELECTED);

  const tooShort = moderation.moderate(
    {
      category: FeedbackCategory.BUG_REPORT,
      appArea: FeedbackArea.QUEST_BOARD,
      title: 'Bug',
      description: 'Não deu certo.',
    },
    createDefaultContext()
  );
  assert.equal(tooShort.status, ModerationStatus.REJECTED);
  assert.equal(tooShort.rejectionReason, ModerationRejectionReason.TOO_SHORT);

  const gibberish = moderation.moderate(
    {
      category: FeedbackCategory.BUG_REPORT,
      appArea: FeedbackArea.GENERAL,
      title: 'asdfghjkl',
      description: 'asdfghjkl qwertyyuiop zxcvbnm aaaaaa',
    },
    createDefaultContext()
  );
  assert.equal(gibberish.status, ModerationStatus.REJECTED);
  assert.equal(gibberish.rejectionReason, ModerationRejectionReason.GIBBERISH);
});

test('rejects profanity, leetspeak abuse, and scam links while allowing benign Portuguese words', () => {
  const moderation = createModerationService();

  const profanity = moderation.moderate(
    {
      category: FeedbackCategory.BUG_REPORT,
      appArea: FeedbackArea.QUEST_BOARD,
      title: 'Erro na tela de missões',
      description: 'esse app eh uma m3rd4 p0rr4 vai se foder e travou meu botao',
    },
    createDefaultContext()
  );
  assert.equal(profanity.status, ModerationStatus.REJECTED);
  assert.equal(profanity.rejectionReason, ModerationRejectionReason.PROFANITY);

  const scamLink = moderation.moderate(
    {
      category: FeedbackCategory.IMPROVEMENT,
      appArea: FeedbackArea.GENERAL,
      title: 'Sugestão para loja de recompensas',
      description: 'ganhe dinheiro facil no tigrinho clicando em https://bit.ly/abc agora',
    },
    createDefaultContext()
  );
  assert.equal(scamLink.status, ModerationStatus.REJECTED);
  assert.equal(scamLink.rejectionReason, ModerationRejectionReason.PROFANITY);

  const benignWords = moderation.moderate(
    {
      category: FeedbackCategory.BUG_REPORT,
      appArea: FeedbackArea.TUNNEL_MODE,
      title: 'Travamento no computador com assinatura clássica',
      description:
        'No computador o foco do cronômetro no modo túnel travou ao clicar no botão de custo e assinatura.',
    },
    createDefaultContext()
  );
  assert.equal(benignWords.status, ModerationStatus.APPROVED);
});

test('rejects off-topic content, duplicates, and rate-limited bursts', () => {
  const moderation = createModerationService();

  const offTopic = moderation.moderate(
    {
      category: FeedbackCategory.UX_IDEA,
      appArea: FeedbackArea.GENERAL,
      title: 'Receita especial de domingo',
      description:
        'Hoje eu fiz uma receita de bolo de cenoura maravilhosa assistindo jogo do flamengo.',
    },
    createDefaultContext()
  );
  assert.equal(offTopic.status, ModerationStatus.REJECTED);
  assert.equal(offTopic.rejectionReason, ModerationRejectionReason.OFF_TOPIC);

  const duplicateHash = moderation.moderate(
    {
      category: FeedbackCategory.BUG_REPORT,
      appArea: FeedbackArea.BRAIN_DUMP,
      title: 'Erro ao converter Brain Dump',
      description:
        'Quando clico em converter pensamento no Brain Dump, a missão nova não aparece no topo.',
    },
    createDefaultContext({ existingHashMatchCount: 1 })
  );
  assert.equal(duplicateHash.status, ModerationStatus.REJECTED);
  assert.equal(duplicateHash.rejectionReason, ModerationRejectionReason.DUPLICATE);

  const nearDuplicate = moderation.moderate(
    {
      category: FeedbackCategory.BUG_REPORT,
      appArea: FeedbackArea.BRAIN_DUMP,
      title: 'Erro ao converter Brain Dump',
      description:
        'Quando clico em converter pensamento no Brain Dump, a missão nova não aparece na lista.',
    },
    createDefaultContext({
      recentSubmissionTexts: [
        'Erro ao converter Brain Dump Quando clico em converter pensamento no Brain Dump, a missão nova não aparece no topo.',
      ],
    })
  );
  assert.equal(nearDuplicate.status, ModerationStatus.REJECTED);
  assert.equal(nearDuplicate.rejectionReason, ModerationRejectionReason.DUPLICATE);

  const rateLimited = moderation.moderate(
    {
      category: FeedbackCategory.IMPROVEMENT,
      appArea: FeedbackArea.REWARD_SHOP,
      title: 'Filtro na loja de recompensas',
      description:
        'Poderia ter um filtro na loja de recompensas para ver só os itens que posso resgatar agora.',
    },
    createDefaultContext({ secondsSinceLastSubmission: 10 })
  );
  assert.equal(rateLimited.status, ModerationStatus.REJECTED);
  assert.equal(rateLimited.rejectionReason, ModerationRejectionReason.RATE_LIMITED);
});

test('calculates progressive XP multipliers across contributor tiers and daily cap', () => {
  const calculator = new ProgressiveFeedbackRewardCalculator();

  const makeProgress = (approvedCount: number, dailyRewardedCount = 0): ContributorProgress => ({
    userId: 'user-1',
    approvedCount,
    rejectedCount: 0,
    totalFeedbackXp: 0,
    totalFeedbackCoins: 0,
    contributorTier: calculator.resolveTier(approvedCount),
    dailyRewardedCount,
    dailyWindowDate: '2026-12-15',
    dailyRewardCap: FEEDBACK_DAILY_REWARD_CAP,
    lastSubmissionAt: UNSET_DATE_SENTINEL,
    ...calculator.getNextTierProgress(approvedCount),
  });

  const first = calculator.calculateReward(
    FeedbackCategory.BUG_REPORT,
    makeProgress(0, 0),
    '2026-12-15'
  );
  assert.equal(first.grantStatus, RewardGrantStatus.GRANTED);
  assert.equal(first.previousTier, ContributorTier.NONE);
  assert.equal(first.currentTier, ContributorTier.SCOUT);
  assert.equal(first.tierUp, true);
  assert.equal(first.xpAwarded, 40);
  assert.equal(first.coinsAwarded, 15);

  const third = calculator.calculateReward(
    FeedbackCategory.BUG_REPORT,
    makeProgress(2, 0),
    '2026-12-15'
  );
  assert.equal(third.currentTier, ContributorTier.BUG_HUNTER);
  assert.equal(third.tierUp, true);
  assert.equal(third.appliedMultiplier, 1.2);
  assert.equal(third.xpAwarded, 48);
  assert.equal(third.coinsAwarded, 18);

  const sixth = calculator.calculateReward(
    FeedbackCategory.BUG_REPORT,
    makeProgress(5, 0),
    '2026-12-15'
  );
  assert.equal(sixth.currentTier, ContributorTier.CODE_GUARDIAN);
  assert.equal(sixth.tierUp, true);
  assert.equal(sixth.appliedMultiplier, 1.4);
  assert.equal(sixth.xpAwarded, 56);
  assert.equal(sixth.coinsAwarded, 21);

  const twelfth = calculator.calculateReward(
    FeedbackCategory.BUG_REPORT,
    makeProgress(11, 0),
    '2026-12-15'
  );
  assert.equal(twelfth.currentTier, ContributorTier.COMMUNITY_LEGEND);
  assert.equal(twelfth.tierUp, true);
  assert.equal(twelfth.appliedMultiplier, 1.6);
  assert.equal(twelfth.xpAwarded, 64);
  assert.equal(twelfth.coinsAwarded, 24);

  const capped = calculator.calculateReward(
    FeedbackCategory.BUG_REPORT,
    makeProgress(4, FEEDBACK_DAILY_REWARD_CAP),
    '2026-12-15'
  );
  assert.equal(capped.grantStatus, RewardGrantStatus.DAILY_CAP_REACHED);
  assert.equal(capped.xpAwarded, 0);
  assert.equal(capped.coinsAwarded, 0);
});

test('SubmitFeedbackUseCase and GetFeedbackOverviewUseCase orchestrate persistence and rewards cleanly', async () => {
  const repository = new InMemoryFeedbackRepository();
  const rewardGateway = new FakePlayerRewardGateway();
  rewardGateway.nextOutcome = { leveledUp: true, newLevel: 2 };
  const clock = new FixedClock(Date.parse('2026-12-15T18:00:00.000Z'));

  const submitUseCase = new SubmitFeedbackUseCase(
    createModerationService(),
    new ProgressiveFeedbackRewardCalculator(),
    repository,
    rewardGateway,
    new SequentialIdGenerator(),
    new NodeSha256ContentHasher(),
    clock
  );

  const overviewUseCase = new GetFeedbackOverviewUseCase(
    repository,
    new ProgressiveFeedbackRewardCalculator()
  );

  const validDraft: FeedbackDraft = {
    category: FeedbackCategory.BUG_REPORT,
    appArea: FeedbackArea.QUEST_BOARD,
    title: 'Botão de concluir missão falhou no celular',
    description:
      'Ao clicar em concluir uma missão rápida no celular, o modal de level up demorou para abrir.',
  };

  const approvedResult = await submitUseCase.execute({
    userId: 'hero-1',
    draft: validDraft,
  });

  assert.equal(approvedResult.moderation.status, ModerationStatus.APPROVED);
  assert.equal(approvedResult.reward.grantStatus, RewardGrantStatus.GRANTED);
  assert.equal(approvedResult.reward.xpAwarded, 40);
  assert.equal(approvedResult.reward.coinsAwarded, 15);
  assert.equal(approvedResult.reward.leveledUp, true);
  assert.equal(approvedResult.reward.newLevel, 2);
  assert.equal(approvedResult.progress.approvedCount, 1);
  assert.equal(approvedResult.progress.contributorTier, ContributorTier.SCOUT);
  assert.equal(rewardGateway.grantedCalls.length, 1);
  assert.equal(repository.submissions.length, 1);
  assert.ok((repository.logsBySubmission.get(approvedResult.submission.id)?.length ?? 0) >= 5);

  const rateLimitedResult = await submitUseCase.execute({
    userId: 'hero-1',
    draft: {
      category: FeedbackCategory.IMPROVEMENT,
      appArea: FeedbackArea.REWARD_SHOP,
      title: 'Nova categoria na loja de recompensas',
      description:
        'Queria organizar os itens da loja de recompensas por custo de moedas na tela principal.',
    },
  });
  assert.equal(rateLimitedResult.moderation.status, ModerationStatus.REJECTED);
  assert.equal(
    rateLimitedResult.moderation.rejectionReason,
    ModerationRejectionReason.RATE_LIMITED
  );
  assert.equal(rateLimitedResult.submission.id, UNPERSISTED_SUBMISSION_ID);
  assert.equal(repository.submissions.length, 1);

  clock.advanceMs(60_000);
  rewardGateway.nextOutcome = { leveledUp: false, newLevel: 0 };

  const rejectedShortResult = await submitUseCase.execute({
    userId: 'hero-1',
    draft: {
      category: FeedbackCategory.UX_IDEA,
      appArea: FeedbackArea.GENERAL,
      title: 'Curto',
      description: 'Muito curto.',
    },
  });
  assert.equal(rejectedShortResult.moderation.status, ModerationStatus.REJECTED);
  assert.equal(
    rejectedShortResult.moderation.rejectionReason,
    ModerationRejectionReason.TOO_SHORT
  );
  assert.notEqual(rejectedShortResult.submission.id, UNPERSISTED_SUBMISSION_ID);
  assert.equal(rejectedShortResult.progress.rejectedCount, 1);
  assert.equal(rewardGateway.grantedCalls.length, 1);

  const overview = await overviewUseCase.execute('hero-1');
  assert.equal(overview.progress.approvedCount, 1);
  assert.equal(overview.progress.rejectedCount, 1);
  assert.equal(overview.progress.nextTier, ContributorTier.BUG_HUNTER);
  assert.equal(overview.submissions.length, 2);
});
