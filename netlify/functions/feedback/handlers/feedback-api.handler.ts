import { FeedbackArea } from '../../../../src/features/feedback/domain/enums/feedback-area.enum';
import { FeedbackCategory } from '../../../../src/features/feedback/domain/enums/feedback-category.enum';
import { FeedbackDraft } from '../../../../src/features/feedback/domain/interfaces/feedback-draft.interface';
import { FeedbackHistoryResponse } from '../../../../src/features/feedback/domain/interfaces/feedback-history-response.interface';
import { SubmitFeedbackResult } from '../../../../src/features/feedback/domain/interfaces/submit-feedback-result.interface';
import { SqlClient } from '../../_lib/db';
import { createFeedbackServerContainer } from '../container/feedback-server.container';

function resolveEnumValue<T extends Record<string, string>>(
  enumObj: T,
  raw: unknown,
  fallback: T[keyof T]
): T[keyof T] {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  const values = Object.values(enumObj);
  return values.includes(trimmed) ? (trimmed as T[keyof T]) : fallback;
}

function parseDraft(rawBody: unknown): FeedbackDraft {
  const record =
    rawBody && typeof rawBody === 'object' ? (rawBody as Record<string, unknown>) : {};

  return {
    category: resolveEnumValue(
      FeedbackCategory,
      record.category,
      FeedbackCategory.UNSELECTED
    ),
    appArea: resolveEnumValue(FeedbackArea, record.appArea, FeedbackArea.UNSPECIFIED),
    title: typeof record.title === 'string' ? record.title : '',
    description: typeof record.description === 'string' ? record.description : '',
  };
}

export async function handleGetFeedbackOverview(
  sql: SqlClient,
  userId: string
): Promise<FeedbackHistoryResponse> {
  const { getFeedbackOverviewUseCase } = createFeedbackServerContainer(sql);
  return getFeedbackOverviewUseCase.execute(userId);
}

export async function handleSubmitFeedback(
  sql: SqlClient,
  userId: string,
  rawBody: unknown
): Promise<SubmitFeedbackResult> {
  const { submitFeedbackUseCase } = createFeedbackServerContainer(sql);
  const draft = parseDraft(rawBody);
  return submitFeedbackUseCase.execute({ userId, draft });
}
