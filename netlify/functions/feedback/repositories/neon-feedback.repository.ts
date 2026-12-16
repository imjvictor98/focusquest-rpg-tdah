import {
  FEEDBACK_DAILY_REWARD_CAP,
  UNSET_DATE_SENTINEL,
} from '../../../../src/features/feedback/domain/constants/feedback-rules.constants';
import { ContributorTier } from '../../../../src/features/feedback/domain/enums/contributor-tier.enum';
import { FeedbackArea } from '../../../../src/features/feedback/domain/enums/feedback-area.enum';
import { FeedbackCategory } from '../../../../src/features/feedback/domain/enums/feedback-category.enum';
import { IssueResolutionStatus } from '../../../../src/features/feedback/domain/enums/issue-resolution-status.enum';
import { ModerationRejectionReason } from '../../../../src/features/feedback/domain/enums/moderation-rejection-reason.enum';
import { ModerationSource } from '../../../../src/features/feedback/domain/enums/moderation-source.enum';
import { ModerationStatus } from '../../../../src/features/feedback/domain/enums/moderation-status.enum';
import { RewardGrantStatus } from '../../../../src/features/feedback/domain/enums/reward-grant-status.enum';
import { ContributorProgress } from '../../../../src/features/feedback/domain/interfaces/contributor-progress.interface';
import { FeedbackEntry } from '../../../../src/features/feedback/domain/interfaces/feedback-entry.interface';
import { IFeedbackRepository } from '../../../../src/features/feedback/domain/interfaces/feedback-repository.interface';
import { IFeedbackRewardCalculator } from '../../../../src/features/feedback/domain/interfaces/feedback-reward-calculator.interface';
import { IIdGenerator } from '../../../../src/features/feedback/domain/interfaces/id-generator.interface';
import { ModerationRuleTrace } from '../../../../src/features/feedback/domain/interfaces/moderation-rule-trace.interface';
import { SqlClient } from '../../_lib/db';
import { DbContributorProgressRow } from '../interfaces/db-contributor-progress-row.interface';
import { DbFeedbackSubmissionRow } from '../interfaces/db-feedback-submission-row.interface';

function toIsoString(value: string | Date | undefined, fallback = UNSET_DATE_SENTINEL): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return value;
  }
  return fallback;
}

function parseEnum<T extends Record<string, string>>(
  enumObj: T,
  raw: string,
  fallback: T[keyof T]
): T[keyof T] {
  const values = Object.values(enumObj);
  return values.includes(raw) ? (raw as T[keyof T]) : fallback;
}

export class NeonFeedbackRepository implements IFeedbackRepository {
  constructor(
    private readonly sql: SqlClient,
    private readonly rewardCalculator: IFeedbackRewardCalculator,
    private readonly idGenerator: IIdGenerator
  ) {}

  public async getContributorProgress(userId: string): Promise<ContributorProgress> {
    const rows = (await this.sql`
      SELECT
        user_id,
        approved_count,
        rejected_count,
        total_feedback_xp,
        total_feedback_coins,
        contributor_tier,
        daily_rewarded_count,
        daily_window_date,
        last_submission_at,
        updated_at
      FROM contributor_progress
      WHERE user_id = ${userId}
      LIMIT 1
    `) as DbContributorProgressRow[];

    if (rows.length === 0) {
      const tierProgress = this.rewardCalculator.getNextTierProgress(0);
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
        nextTier: tierProgress.nextTier,
        approvedNeededForNextTier: tierProgress.approvedNeededForNextTier,
      };
    }

    const row = rows[0];
    const approvedCount = Number(row.approved_count ?? 0);
    const tierProgress = this.rewardCalculator.getNextTierProgress(approvedCount);

    return {
      userId: row.user_id,
      approvedCount,
      rejectedCount: Number(row.rejected_count ?? 0),
      totalFeedbackXp: Number(row.total_feedback_xp ?? 0),
      totalFeedbackCoins: Number(row.total_feedback_coins ?? 0),
      contributorTier: parseEnum(
        ContributorTier,
        row.contributor_tier,
        ContributorTier.NONE
      ),
      dailyRewardedCount: Number(row.daily_rewarded_count ?? 0),
      dailyWindowDate: row.daily_window_date || UNSET_DATE_SENTINEL,
      dailyRewardCap: FEEDBACK_DAILY_REWARD_CAP,
      lastSubmissionAt: toIsoString(row.last_submission_at),
      nextTier: tierProgress.nextTier,
      approvedNeededForNextTier: tierProgress.approvedNeededForNextTier,
    };
  }

  public async listUserSubmissions(userId: string, limit: number): Promise<FeedbackEntry[]> {
    const rows = (await this.sql`
      SELECT
        id,
        user_id,
        category,
        app_area,
        title,
        description,
        content_hash,
        moderation_status,
        rejection_reason,
        moderation_score,
        moderation_source,
        issue_resolution_status,
        reward_grant_status,
        xp_awarded,
        coins_awarded,
        applied_tier,
        created_at,
        updated_at
      FROM feedback_submissions
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT ${limit}
    `) as DbFeedbackSubmissionRow[];

    return rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      category: parseEnum(FeedbackCategory, row.category, FeedbackCategory.IMPROVEMENT),
      appArea: parseEnum(FeedbackArea, row.app_area, FeedbackArea.UNSPECIFIED),
      title: row.title,
      description: row.description,
      contentHash: row.content_hash,
      moderationStatus: parseEnum(
        ModerationStatus,
        row.moderation_status,
        ModerationStatus.PENDING
      ),
      rejectionReason: parseEnum(
        ModerationRejectionReason,
        row.rejection_reason,
        ModerationRejectionReason.NONE
      ),
      moderationScore: Number(row.moderation_score ?? 0),
      moderationSource: parseEnum(
        ModerationSource,
        row.moderation_source,
        ModerationSource.HEURISTIC
      ),
      issueResolutionStatus: parseEnum(
        IssueResolutionStatus,
        row.issue_resolution_status,
        IssueResolutionStatus.OPEN
      ),
      rewardGrantStatus: parseEnum(
        RewardGrantStatus,
        row.reward_grant_status,
        RewardGrantStatus.NONE
      ),
      xpAwarded: Number(row.xp_awarded ?? 0),
      coinsAwarded: Number(row.coins_awarded ?? 0),
      appliedTier: parseEnum(ContributorTier, row.applied_tier, ContributorTier.NONE),
      createdAt: toIsoString(row.created_at),
      updatedAt: toIsoString(row.updated_at),
    }));
  }

  public async countMatchingContentHash(
    userId: string,
    contentHash: string
  ): Promise<number> {
    const rows = (await this.sql`
      SELECT COUNT(*)::int AS match_count
      FROM feedback_submissions
      WHERE user_id = ${userId}
        AND content_hash = ${contentHash}
        AND moderation_status = 'APPROVED'
    `) as Array<{ match_count: number | string }>;

    return Number(rows[0]?.match_count ?? 0);
  }

  public async listRecentSubmissionTexts(userId: string, limit: number): Promise<string[]> {
    const rows = (await this.sql`
      SELECT title, description
      FROM feedback_submissions
      WHERE user_id = ${userId}
        AND moderation_status = 'APPROVED'
      ORDER BY created_at DESC
      LIMIT ${limit}
    `) as Array<{ title: string; description: string }>;

    return rows.map((row) => `${row.title} ${row.description}`);
  }

  public async getLastSubmissionTimestampMs(userId: string): Promise<number> {
    const rows = (await this.sql`
      SELECT MAX(created_at) AS last_created_at
      FROM feedback_submissions
      WHERE user_id = ${userId}
        AND (
          moderation_status = 'APPROVED'
          OR rejection_reason IN ('PROFANITY', 'GIBBERISH', 'DUPLICATE')
        )
    `) as Array<{ last_created_at: string | Date | null }>;

    const raw = rows[0]?.last_created_at;
    if (!raw) return 0;
    const ms = raw instanceof Date ? raw.getTime() : Date.parse(String(raw));
    return Number.isFinite(ms) ? ms : 0;
  }

  public async saveSubmissionWithLogs(
    entry: FeedbackEntry,
    traces: ModerationRuleTrace[]
  ): Promise<void> {
    await this.sql`
      INSERT INTO feedback_submissions (
        id,
        user_id,
        category,
        app_area,
        title,
        description,
        content_hash,
        moderation_status,
        rejection_reason,
        moderation_score,
        moderation_source,
        issue_resolution_status,
        reward_grant_status,
        xp_awarded,
        coins_awarded,
        applied_tier,
        created_at,
        updated_at
      ) VALUES (
        ${entry.id},
        ${entry.userId},
        ${entry.category},
        ${entry.appArea},
        ${entry.title},
        ${entry.description},
        ${entry.contentHash},
        ${entry.moderationStatus},
        ${entry.rejectionReason},
        ${entry.moderationScore},
        ${entry.moderationSource},
        ${entry.issueResolutionStatus},
        ${entry.rewardGrantStatus},
        ${entry.xpAwarded},
        ${entry.coinsAwarded},
        ${entry.appliedTier},
        ${entry.createdAt},
        ${entry.updatedAt}
      )
    `;

    for (const trace of traces) {
      const logId = this.idGenerator.generate();
      await this.sql`
        INSERT INTO feedback_moderation_logs (
          id,
          submission_id,
          rule_name,
          decision,
          rejection_reason,
          confidence_score,
          details
        ) VALUES (
          ${logId},
          ${entry.id},
          ${trace.ruleName},
          ${trace.decision},
          ${trace.rejectionReason},
          ${trace.confidenceScore},
          ${JSON.stringify(trace.details)}::jsonb
        )
      `;
    }
  }

  public async upsertContributorProgress(progress: ContributorProgress): Promise<void> {
    const lastSubIso =
      progress.lastSubmissionAt === UNSET_DATE_SENTINEL
        ? new Date().toISOString()
        : progress.lastSubmissionAt;

    await this.sql`
      INSERT INTO contributor_progress (
        user_id,
        approved_count,
        rejected_count,
        total_feedback_xp,
        total_feedback_coins,
        contributor_tier,
        daily_rewarded_count,
        daily_window_date,
        last_submission_at,
        updated_at
      ) VALUES (
        ${progress.userId},
        ${progress.approvedCount},
        ${progress.rejectedCount},
        ${progress.totalFeedbackXp},
        ${progress.totalFeedbackCoins},
        ${progress.contributorTier},
        ${progress.dailyRewardedCount},
        ${progress.dailyWindowDate},
        ${lastSubIso},
        NOW()
      )
      ON CONFLICT (user_id) DO UPDATE
      SET
        approved_count = EXCLUDED.approved_count,
        rejected_count = EXCLUDED.rejected_count,
        total_feedback_xp = EXCLUDED.total_feedback_xp,
        total_feedback_coins = EXCLUDED.total_feedback_coins,
        contributor_tier = EXCLUDED.contributor_tier,
        daily_rewarded_count = EXCLUDED.daily_rewarded_count,
        daily_window_date = EXCLUDED.daily_window_date,
        last_submission_at = EXCLUDED.last_submission_at,
        updated_at = NOW()
    `;
  }
}
