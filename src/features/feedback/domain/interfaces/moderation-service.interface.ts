import { FeedbackDraft } from './feedback-draft.interface';
import { ModerationContext } from './moderation-context.interface';
import { ModerationResult } from './moderation-result.interface';

export interface IModerationService {
  moderate(draft: FeedbackDraft, context: ModerationContext): ModerationResult;
}
