import { FeedbackDraft } from './feedback-draft.interface';
import { ModerationContext } from './moderation-context.interface';
import { ModerationRuleTrace } from './moderation-rule-trace.interface';

export interface IModerationRule {
  readonly name: string;
  evaluate(draft: FeedbackDraft, context: ModerationContext): ModerationRuleTrace;
}
